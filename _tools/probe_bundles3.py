import requests, json, sys, io, os
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
root = r"C:\Users\chim to dan\Downloads\jb AI\sunwin_dump"
cfg = json.load(open(root + r"\_ext\bundle_config_staticmt.json", encoding="utf-8"))
s = requests.Session(); s.headers["User-Agent"] = "Mozilla/5.0"
for name in ["ico-game-pack", "lobby", "base", "main", "resources", "aviator", "cc30-sicbo-taiphu-3979"]:
    e = cfg.get(name)
    if not e:
        print("missing", name); continue
    base = f"https://staticmt.net/bundles/{name}-{e['md5']}/"
    for f in [f"config.{e['version']}.json", f"index.{e['version']}.js"]:
        r = s.get(base + f, timeout=30)
        print(name, f, r.status_code, len(r.content), r.headers.get("content-type"))
        if r.ok:
            out = os.path.join(root, "staticmt", f"bundles/{name}-{e['md5']}", f)
            os.makedirs(os.path.dirname(out), exist_ok=True)
            open(out, "wb").write(r.content)
