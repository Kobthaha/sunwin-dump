import requests, sys, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
s = requests.Session()
s.headers["User-Agent"] = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0 Safari/537.36"
base = "https://web.sunwin.supplies/"
probes = [
    "assets/base/config.70499.json", "assets/base/index.70499.js",
    "assets/base/config.json", "assets/base/index.js",
    "assets/bundles/lobby/config.3cfe8.json", "assets/bundles/lobby/index.3cfe8.js",
    "assets/bundles/base/config.70499.json",
    "assets/bundles/miteks/plugins/events.c282e.js",
    "assets/bundles/dual/config.b071f.json",
    "remote/lobby/config.3cfe8.json",
    "assets/remote/lobby/config.3cfe8.json",
    "assets/internal/config.50043.json", "assets/internal/index.50043.js",
    "assets/resources/config.d0e07.json", "assets/resources/index.d0e07.js",
    "src/chunks/bundle.36b5f.js", "src/settings.d689b.json",
]
for p in probes:
    try:
        r = s.get(base + p, timeout=25)
        print(r.status_code, len(r.content), p)
    except Exception as e:
        print("ERR", p, e)
