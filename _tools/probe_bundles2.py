import requests, json, sys, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
s = requests.Session(); s.headers["User-Agent"] = "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"
root = r"C:\Users\chim to dan\Downloads\jb AI\sunwin_dump"
cfg = json.load(open(root + r"\_ext\bundle_config_staticmt.json", encoding="utf-8"))
print("bundles:", len(cfg), list(cfg.keys())[:12])
base = cfg.get("base") or cfg.get("lobby")
print("sample entry:", json.dumps(base)[:300])
for p in ["bundles/base/config.70499.json", "bundles/base/index.70499.js", "bundles/lobby/config.3cfe8.json", "bundles/lobby/index.3cfe8.js",
          "bundles/base/config.json", "bundles/lobby/config.json"]:
    r = s.get("https://staticmt.net/" + p, timeout=25)
    print(r.status_code, len(r.content), r.headers.get("content-type"), p, r.text[:90].replace("\n", " "))
    if r.ok and "json" in (r.headers.get("content-type") or "") or (r.ok and p.endswith(".js") and len(r.content) > 1000):
        out = root + "\\staticmt\\" + p.replace("/", "\\").split("?")[0]
        import os; os.makedirs(os.path.dirname(out), exist_ok=True)
        open(out, "wb").write(r.content)
