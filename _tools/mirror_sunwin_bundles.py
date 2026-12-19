#!/usr/bin/env python3
"""Mirror all Cocos remote bundles (staticmt.net) for sunwin. Phase 1: config/index/import. Phase 2: native."""
import concurrent.futures as cf
import json, os, sys, threading, time
from urllib.parse import urljoin
import requests

ROOT = r"C:\Users\chim to dan\Downloads\jb AI\sunwin_dump\staticmt"
CFG = r"C:\Users\chim to dan\Downloads\jb AI\sunwin_dump\_ext\bundle_config_staticmt.json"
BASE = "https://staticmt.net/"
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
PHASE = sys.argv[1] if len(sys.argv) > 1 else "import"
ONLY = set(sys.argv[2:]) if len(sys.argv) > 2 else None

local = threading.local()
lock = threading.Lock()
manifest_path = os.path.join(ROOT, f"_manifest_{PHASE}.json")
manifest = {}
if os.path.exists(manifest_path):
    try:
        manifest = json.load(open(manifest_path, encoding="utf-8"))
    except Exception:
        manifest = {}

def sess():
    if not hasattr(local, "s"):
        local.s = requests.Session()
        local.s.headers["User-Agent"] = UA
    return local.s

def save(rel, content):
    p = os.path.join(ROOT, *rel.split("/"))
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "wb") as f:
        f.write(content)

def get(url, tries=2):
    for t in range(tries):
        try:
            r = sess().get(url, timeout=45)
            return r.status_code, r.content
        except Exception as e:
            if t == tries - 1:
                return "ERR", str(e).encode()
            time.sleep(1.0)

COMP = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"
def expand_uuid(u):
    """Expand Cocos compressed uuid (22/23 chars) to full 36-char uuid."""
    if len(u) >= 36 and u.count("-") == 4:
        return u
    if len(u) == 9:  # short/simple uuid used for some builtin/sub assets: pad as-is
        return u
    # 22-char compressed: first 2 chars kept, next 20 chars base64 -> 15 bytes hex => total 32 hex + 4 dashes
    if len(u) == 22:
        head = u[:2]
        out = []
        i = 2
        while i < 22:
            c1 = COMP.index(u[i]) if u[i] in COMP else 0
            c2 = COMP.index(u[i+1]) if i+1 < 22 and u[i+1] in COMP else 0
            c3 = COMP.index(u[i+2]) if i+2 < 22 and u[i+2] in COMP else 0
            out.append(((c1 << 2) | (c2 >> 4)) & 0xFF)
            out.append(((c2 << 4) | (c3 >> 2)) & 0xFF)
            out.append(((c3 << 6) | (COMP.index(u[i+3]) if i+3 < 22 and u[i+3] in COMP else 0)) & 0xFF)
            i += 4
        hexs = head + bytes(out[:15]).hex()
        hexs = hexs[:32]
        return f"{hexs[0:8]}-{hexs[8:12]}-{hexs[12:16]}-{hexs[16:20]}-{hexs[20:32]}"
    return u

NATIVE_EXTS = ["png", "bin", "plist", "json", "mp3", "ogg", "wav", "jpg", "jpeg", "webp", "ttf", "fnt", "atlas", "txt", "xml", "mp4", "gif", "otf", "skel", "spine", "zip", "cconb"]

def process_bundle(item):
    name, e = item
    if ONLY and name not in ONLY:
        return None
    ver, md5 = e["version"], e["md5"]
    bdir = f"bundles/{name}-{md5}"
    results = {}
    # config
    cpath = f"{bdir}/config.{ver}.json"
    full = os.path.join(ROOT, *cpath.split("/"))
    cfg = None
    if os.path.exists(full):
        try: cfg = json.loads(open(full, encoding="utf-8").read())
        except Exception: cfg = None
    if cfg is None:
        code, body = get(BASE + cpath)
        results[cpath] = {"status": code, "bytes": len(body)}
        if code == 200:
            save(cpath, body)
            try: cfg = json.loads(body.decode("utf-8", "replace"))
            except Exception: cfg = None
    else:
        results[cpath] = {"status": "cached", "bytes": os.path.getsize(full)}
    # index js
    ipath = f"{bdir}/index.{ver}.js"
    full = os.path.join(ROOT, *ipath.split("/"))
    if os.path.exists(full) and os.path.getsize(full) > 0:
        results[ipath] = {"status": "cached", "bytes": os.path.getsize(full)}
    else:
        code, body = get(BASE + ipath)
        results[ipath] = {"status": code, "bytes": len(body)}
        if code == 200 and len(body) > 20:
            save(ipath, body)
    if cfg is None:
        return name, results

    uuids = cfg.get("uuids", [])
    types = cfg.get("types", [])
    paths = cfg.get("paths", {})
    versions = cfg.get("versions", {})
    imp = versions.get("import", [])
    nat = versions.get("native", [])
    redirect = cfg.get("redirect", [])

    if PHASE in ("import", "all"):
        # pack members are covered by the pack file; only packs and unpacked uuids have import files
        packed_idx = set()
        for pk, members in (cfg.get("packs") or {}).items():
            for mbr in members:
                try: packed_idx.add(int(mbr))
                except Exception: pass
        imp_items = []
        for i in range(0, len(imp) - 1, 2):
            key = imp[i]
            idx = key if isinstance(key, int) else None
            if idx is not None and idx in packed_idx:
                if uuids[idx] not in (cfg.get("packs") or {}):
                    continue
            if isinstance(key, int):
                if key >= len(uuids): continue
                u = uuids[key]
            else:
                u = str(key)
            imp_items.append((u, imp[i+1]))
        # packs keys are also import files; ensure covered
        for k in (cfg.get("packs") or {}).keys():
            if not any(u == k for u, _ in imp_items):
                for i in range(0, len(imp) - 1, 2):
                    key = imp[i]
                    if isinstance(key, int) and key < len(uuids) and uuids[key] == k:
                        imp_items.append((k, imp[i+1])); break
                    if isinstance(key, str) and key == k:
                        imp_items.append((k, imp[i+1])); break
        for u, h in imp_items:
            u = u.split("@")[0]
            rel = f"{bdir}/import/{u[:2]}/{u}.{h}.json"
            full = os.path.join(ROOT, *rel.split("/"))
            if os.path.exists(full) and os.path.getsize(full) > 0:
                results[rel] = {"status": "cached", "bytes": os.path.getsize(full)}
                continue
            code, body = get(BASE + rel)
            if code == 200 and len(body) > 0:
                save(rel, body)
                results[rel] = {"status": 200, "bytes": len(body)}
            else:
                alt = f"{bdir}/import/{u[:2]}/{u}.{h}.bin"
                code2, body2 = get(BASE + alt)
                if code2 == 200 and len(body2) > 0:
                    save(alt, body2)
                    results[alt] = {"status": 200, "bytes": len(body2)}
                else:
                    results[rel] = {"status": code, "bytes": len(body)}

    if PHASE in ("native", "all"):
        # map uuid -> type name for ext guessing
        utype = {}
        for k, v in paths.items():
            try:
                idx = int(k)
                if idx < len(uuids) and len(v) >= 2 and isinstance(v[1], int) and v[1] < len(types):
                    utype[uuids[idx].split("@")[0]] = types[v[1]]
            except Exception:
                pass
        for i in range(0, len(nat) - 1, 2):
            idx = nat[i]; h = nat[i+1]
            if isinstance(idx, int):
                if idx >= len(uuids): continue
                raw = uuids[idx].split("@")[0]
            else:
                raw = str(idx).split("@")[0]
            eu = expand_uuid(raw)
            relbase = f"{bdir}/native/{eu[:2]}/{eu}.{h}"
            fullbase = os.path.join(ROOT, *relbase.split("/"))
            # cached?
            hit = None
            d = os.path.dirname(fullbase); bn = os.path.basename(fullbase) + "."
            if os.path.isdir(d):
                for fn in os.listdir(d):
                    if fn.startswith(bn):
                        hit = fn; break
            if hit:
                results[f"{relbase}.{hit.rsplit('.',1)[-1]}"] = {"status": "cached", "bytes": os.path.getsize(os.path.join(d, hit))}
                continue
            t = utype.get(raw, "")
            if "Skeleton" in t: order = ["bin", "json", "atlas", "png", "plist"]
            elif "Texture" in t or "Image" in t or "SpriteFrame" in t or "BitmapFont" in t: order = ["png", "jpg", "webp", "jpeg", "bin"]
            elif "Audio" in t: order = ["mp3", "ogg", "wav"]
            elif "Particle" in t: order = ["plist", "json", "png"]
            elif "Json" in t: order = ["json"]
            elif "Text" in t: order = ["txt", "json"]
            elif "Font" in t: order = ["ttf", "otf", "fnt", "png"]
            elif "Buffer" in t or "Asset" in t: order = ["bin", "json", "png"]
            else: order = NATIVE_EXTS
            got = False
            for ext in order:
                rel = f"{relbase}.{ext}"
                code, body = get(BASE + rel)
                if code == 200 and len(body) > 0:
                    save(rel, body)
                    results[rel] = {"status": 200, "bytes": len(body)}
                    got = True
                    break
            if not got:
                results[f"{relbase}.?"] = {"status": 404, "type": t}

    with lock:
        manifest.update(results)
        done = sum(1 for k in manifest if name in k)
        ok = sum(1 for v in results.values() if v.get("status") in (200, "cached"))
        tot = sum(v.get("bytes", 0) for v in results.values() if isinstance(v.get("bytes"), int))
        print(f"[{name}] files_ok={ok}/{len(results)} bytes={tot/1e6:.1f}MB  (manifest {len(manifest)})", flush=True)
    return name, results

def main():
    cfg = json.load(open(CFG, encoding="utf-8"))
    items = [(k, v) for k, v in cfg.items() if isinstance(v, dict) and "md5" in v and "version" in v]
    print(f"bundles: {len(items)} phase={PHASE}", flush=True)
    with cf.ThreadPoolExecutor(max_workers=12) as ex:
        for _ in ex.map(process_bundle, items):
            pass
        with lock:
            json.dump(manifest, open(manifest_path, "w", encoding="utf-8"), indent=1)
    ok = sum(1 for v in manifest.values() if v.get("status") in (200, "cached"))
    tot = sum(v.get("bytes", 0) for v in manifest.values() if isinstance(v.get("bytes"), int))
    print(f"DONE phase={PHASE} ok={ok}/{len(manifest)} total={tot/1e6:.1f}MB", flush=True)

if __name__ == "__main__":
    main()
