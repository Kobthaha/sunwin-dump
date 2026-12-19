#!/usr/bin/env python3
"""Mirror web-host Cocos bundles: internal, resources, main (configs already on disk)."""
import json, os, sys, threading, concurrent.futures as cf
import requests

WEB = "https://web.sunwin.supplies/"
ROOT = r"C:\Users\chim to dan\Downloads\jb AI\sunwin_dump"
s = requests.Session(); s.headers["User-Agent"] = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0 Safari/537.36"
manifest = {}
lock = threading.Lock()

NATIVE_EXTS = ["png", "bin", "plist", "json", "mp3", "ogg", "wav", "jpg", "jpeg", "webp", "ttf", "fnt", "atlas", "txt", "xml", "mp4", "gif", "otf", "skel", "zip"]

def expand_uuid(u):
    COMP = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"
    if len(u) == 22:
        out = []
        for i in range(2, 22, 4):
            chunk = u[i:i+4]
            nums = [COMP.index(ch) if ch in COMP else 0 for ch in chunk]
            out.append(((nums[0] << 2) | (nums[1] >> 4)) & 0xFF)
            out.append(((nums[1] << 4) | (nums[2] >> 2)) & 0xFF)
            out.append(((nums[2] << 6) | nums[3]) & 0xFF)
        raw = (u[:2] + bytes(out).hex())[:32]
        return f"{raw[:8]}-{raw[8:12]}-{raw[12:16]}-{raw[16:20]}-{raw[20:]}"
    return u

def save(rel, body):
    p = os.path.join(ROOT, *rel.split("/"))
    os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, "wb").write(body)

def get(url):
    try:
        r = s.get(url, timeout=45)
        return r.status_code, r.content
    except Exception as e:
        return "ERR", str(e).encode()

def do_bundle(name):
    bdir = f"assets/{name}"
    cfgs = []
    d = os.path.join(ROOT, "assets", name)
    if os.path.isdir(d):
        cfgs = sorted([x for x in os.listdir(d) if x.startswith("config.") and x.endswith(".json")])
    res = {}
    if not cfgs:
        res["cfg"] = "missing"; return name, res
    ver = cfgs[0][len("config."):-len(".json")]
    cfg = json.load(open(os.path.join(d, cfgs[0]), encoding="utf-8"))
    uuids = cfg.get("uuids", []); types = cfg.get("types", [])
    vers = cfg.get("versions", {})
    imp = vers.get("import", []); nat = vers.get("native", [])
    # index js
    for fn in [f"index.{ver}.js", "index.js"]:
        code, body = get(WEB + bdir + "/" + fn)
        if code == 200 and len(body) > 20:
            save(f"{bdir}/{fn}", body); res[fn] = len(body); break
    # imports: pack files + non packed
    packed = set()
    for pk, members in (cfg.get("packs") or {}).items():
        for mbr in members:
            try: packed.add(int(mbr))
            except Exception: packed.add(mbr)
        for i in range(0, len(imp) - 1, 2):
            if isinstance(imp[i], int) and imp[i] < len(uuids) and uuids[imp[i]] == pk:
                h = imp[i+1]
                for ext in ("json", "bin"):
                    rel = f"{bdir}/import/{pk[:2]}/{pk}.{h}.{ext}"
                    fp = os.path.join(ROOT, *rel.split("/"))
                    if os.path.exists(fp) and os.path.getsize(fp) > 0: break
                    code, body = get(WEB + rel)
                    if code == 200 and body:
                        save(rel, body); res[rel] = len(body); break
    for i in range(0, len(imp) - 1, 2):
        key = imp[i]; h = imp[i+1]
        if isinstance(key, int) and key in packed: continue
        u = uuids[key] if isinstance(key, int) and key < len(uuids) else str(key)
        u = u.split("@")[0]
        for ext in ("json", "bin"):
            rel = f"{bdir}/import/{u[:2]}/{u}.{h}.{ext}"
            fp = os.path.join(ROOT, *rel.split("/"))
            if os.path.exists(fp) and os.path.getsize(fp) > 0: break
            code, body = get(WEB + rel)
            if code == 200 and body:
                save(rel, body); res[rel] = len(body); break
    # native: try candidates
    utype = {}
    for k, v in (cfg.get("paths") or {}).items():
        try:
            idx = int(k); utype[uuids[idx]] = types[v[1]] if v[1] < len(types) else ""
        except Exception: pass
    for i in range(0, len(nat) - 1, 2):
        raw = uuids[nat[i]] if isinstance(nat[i], int) and nat[i] < len(uuids) else str(nat[i])
        raw = raw.split("@")[0]; h = nat[i+1]
        eu = expand_uuid(raw)
        relbase = f"{bdir}/native/{eu[:2]}/{eu}.{h}"
        fpbase = os.path.join(ROOT, *relbase.split("/"))
        dd = os.path.dirname(fpbase); bn = os.path.basename(fpbase) + "."
        if os.path.isdir(dd) and any(f.startswith(bn) for f in os.listdir(dd)):
            res[relbase] = "cached"; continue
        t = utype.get(raw, utype.get(uuids[nat[i]] if isinstance(nat[i], int) and nat[i] < len(uuids) else "", ""))
        if "Skeleton" in t: order = ["bin", "json", "atlas", "png", "plist"]
        elif any(x in t for x in ("Texture", "Image", "SpriteFrame", "BitmapFont")): order = ["png", "jpg", "webp", "jpeg", "bin"]
        elif "Audio" in t: order = ["mp3", "ogg", "wav"]
        elif "Particle" in t: order = ["plist", "json"]
        elif "Json" in t: order = ["json"]
        elif "Font" in t: order = ["ttf", "otf", "fnt", "png"]
        else: order = NATIVE_EXTS
        for ext in order:
            rel = f"{relbase}.{ext}"
            code, body = get(WEB + rel)
            if code == 200 and body:
                save(rel, body); res[rel] = len(body); break
        else:
            res[relbase + ".?"] = "404"
    return name, res

def main():
    for name in ["internal", "resources", "main"]:
        n, res = do_bundle(name)
        ok = sum(1 for v in res.values() if v != "404" and v != "missing")
        print(n, "entries", len(res), "ok", ok, flush=True)
        manifest[n] = res
    json.dump(manifest, open(os.path.join(ROOT, "_manifest_webbundles.json"), "w", encoding="utf-8"), indent=1)
    tot = sum(v for r in manifest.values() for v in r.values() if isinstance(v, int))
    print("total bytes", tot)

if __name__ == "__main__":
    main()
