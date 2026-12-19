#!/usr/bin/env python3
"""Resume native asset download for staticmt bundles. Rate-limit aware: honours Retry-After, adaptive pacing."""
import concurrent.futures as cf
import json, os, sys, threading, time
import requests

ROOT = r"C:\Users\chim to dan\Downloads\jb AI\sunwin_dump\staticmt\bundles"
BASE = "https://staticmt.net/bundles/"
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"

COMP = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"
def expand_uuid(u):
    if len(u) == 22:
        out = []
        for i in range(2, 22, 4):
            ch = u[i:i+4]
            n = [COMP.index(c) if c in COMP else 0 for c in ch]
            out += [((n[0] << 2) | (n[1] >> 4)) & 255, ((n[1] << 4) | (n[2] >> 2)) & 255, ((n[2] << 6) | n[3]) & 255]
        raw = (u[:2] + bytes(out).hex())[:32]
        return f"{raw[:8]}-{raw[8:12]}-{raw[12:16]}-{raw[16:20]}-{raw[20:]}"
    return u

lock = threading.Lock()
pause_until = 0.0
delay = 0.4
stats = {"ok": 0, "cached": 0, "fail": 0, "r429": 0}
local = threading.local()

def sess():
    if not hasattr(local, "s"):
        local.s = requests.Session(); local.s.headers["User-Agent"] = UA
    return local.s

def throttled_get(url):
    global pause_until, delay
    while True:
        now = time.time()
        with lock:
            w = pause_until - now
            d = delay
        if w > 0:
            time.sleep(min(w, 30)); continue
        time.sleep(d)
        try:
            r = sess().get(url, timeout=40)
        except Exception as e:
            time.sleep(2); continue
        if r.status_code == 429:
            with lock:
                stats["r429"] += 1
                ra = r.headers.get("Retry-After")
                try: wait = int(ra)
                except Exception: wait = 60
                pause_until = max(pause_until, time.time() + wait + 2)
                delay = min(delay * 1.6, 4.0)
                print(f"[429] pause {wait}s -> next={time.strftime('%H:%M:%S', time.localtime(pause_until))} delay={delay:.2f}", flush=True)
            continue
        return r.status_code, r.content

def ext_order(t):
    if "SkeletonData" in t: return ["bin", "json", "skel", "atlas", "png", "plist"]
    if "Particle" in t: return ["plist", "png", "json"]
    if any(x in t for x in ("Texture", "Image", "SpriteFrame", "BitmapFont")): return ["png", "jpg", "webp", "jpeg"]
    if "Audio" in t: return ["mp3", "ogg", "wav"]
    if "Json" in t: return ["json"]
    if "Text" in t: return ["txt", "json"]
    if "ttf" in t or "Font" in t: return ["ttf", "otf", "fnt", "png"]
    if "Buffer" in t or "Asset" in t: return ["bin", "json"]
    return ["png", "bin", "plist", "json", "jpg", "mp3", "ogg", "webp", "atlas", "txt", "ttf"]

def worker(bundle_item):
    name, e, tasks = bundle_item
    d = f"{name}-{e['md5']}"
    res = {}
    for raw, eu, h, t in tasks:
        relbase = f"{d}/native/{eu[:2]}/{eu}.{h}"
        fullbase = os.path.join(ROOT, *relbase.split("/"))
        dd = os.path.dirname(fullbase); bn = os.path.basename(fullbase) + "."
        if os.path.isdir(dd) and any(f.startswith(bn) for f in os.listdir(dd)):
            with lock: stats["cached"] += 1
            continue
        got = None
        for ext in ext_order(t):
            code, body = throttled_get(BASE + f"{relbase}.{ext}")
            if code == 200 and len(body) > 0:
                os.makedirs(dd, exist_ok=True)
                with open(os.path.join(dd, os.path.basename(relbase) + "." + ext), "wb") as f:
                    f.write(body)
                got = ext; break
            if code in (403, 404):
                continue
        with lock:
            if got: stats["ok"] += 1
            else: stats["fail"] += 1
    with lock:
        print(f"[{name}] ok={stats['ok']} cached={stats['cached']} fail={stats['fail']} 429s={stats['r429']}", flush=True)

def main():
    items = []
    for d in sorted(os.listdir(ROOT)):
        p = os.path.join(ROOT, d)
        if not os.path.isdir(p) or "-" not in d: continue
        cfgs = [x for x in os.listdir(p) if x.startswith("config.") and x.endswith(".json")]
        if not cfgs: continue
        try: c = json.load(open(os.path.join(p, cfgs[0]), encoding="utf-8"))
        except Exception: continue
        uuids = c.get("uuids", []); types = c.get("types", [])
        utype = {}
        for k, v in (c.get("paths") or {}).items():
            try:
                idx = int(k)
                if idx < len(uuids) and v[1] < len(types): utype[uuids[idx].split("@")[0]] = types[v[1]]
            except Exception: pass
        nat = (c.get("versions") or {}).get("native", [])
        tasks = []
        for i in range(0, len(nat) - 1, 2):
            idx, h = nat[i], nat[i+1]
            raw = uuids[idx] if isinstance(idx, int) and idx < len(uuids) else str(idx)
            raw = raw.split("@")[0]
            eu = expand_uuid(raw)
            tasks.append((raw, eu, h, utype.get(raw, "")))
        if tasks: items.append((d.rsplit("-", 1)[0], {"md5": d.rsplit("-", 1)[1]}, tasks))
    print(f"bundles with native: {len(items)} tasks={sum(len(x[2]) for x in items)}", flush=True)
    with cf.ThreadPoolExecutor(max_workers=3) as ex:
        list(ex.map(worker, items))
    final = {k: v for k, v in stats.items()}
    json.dump(final, open(os.path.join(ROOT, "_native_stats.json"), "w"), indent=1)
    print("DONE", final, flush=True)

if __name__ == "__main__":
    main()
