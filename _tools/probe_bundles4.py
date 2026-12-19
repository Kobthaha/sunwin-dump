import json, requests, sys, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
c = json.load(open(r"C:\Users\chim to dan\Downloads\jb AI\sunwin_dump\_ext\bundle_config_staticmt.json", encoding="utf-8"))
s = requests.Session(); s.headers["User-Agent"] = "Mozilla/5.0"
for n in ["base-betting-game", "base-card", "baucua", "binh", "blackjack", "lode", "phom", "poker", "tlmn", "xocdia", "sportbook", "slot_avenger", "rongho", "sam", "xito"]:
    e = c[n]
    u = "https://staticmt.net/bundles/%s-%s/config.%s.json" % (n, e["md5"], e["version"])
    r = s.get(u, timeout=20)
    print(r.status_code, len(r.content), n)
    if r.status_code == 200:
        lines = list(c[n].items())
