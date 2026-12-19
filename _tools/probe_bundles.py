import requests, base64, json, sys, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
s = requests.Session(); s.headers["User-Agent"] = "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"
b64 = open(r"C:\Users\chim to dan\Downloads\jb AI\sunwin_dump\_ext\paste_Gmavu9bB.txt").read().strip()
try:
    d = json.loads(base64.b64decode(b64))
    print("PASTE2 decoded keys:", list(d.keys())[:30])
    print("bundles keys:", list(d.get("bundles", {}).keys())[:20], "...", len(d.get("bundles", {})))
    open(r"C:\Users\chim to dan\Downloads\jb AI\sunwin_dump\_ext\paste_Gmavu9bB_decoded.json", "w", encoding="utf-8").write(json.dumps(d, ensure_ascii=False, indent=1))
except Exception as e:
    print("decode err", e)
for host in ["https://staticmt.net/", "https://bundle.sungame.net/", "https://minigame.sungame.net/"]:
    for p in ["bundles/bundle_config.json?time=1", "bundles/bundle_config.json", "bundle_config.json"]:
        try:
            r = s.get(host + p, timeout=20)
            print(r.status_code, len(r.content), host + p, r.text[:120].replace("\n", " "))
            if r.ok and len(r.content) > 200:
                fn = "bundle_config_" + host.split("//")[1].split(".")[0] + ".json"
                open(r"C:\Users\chim to dan\Downloads\jb AI\sunwin_dump\_ext\\" + fn, "wb").write(r.content)
        except Exception as e:
            print("ERR", host + p, str(e)[:90])
    for b, v in [("lobby", "3cfe8"), ("base", "70499")]:
        for path in [f"bundles/{b}/config.{v}.json", f"bundles/{b}/index.{v}.js", f"assets/{b}/config.{v}.json"]:
            try:
                r = s.get(host + path, timeout=20)
                if r.status_code == 200:
                    print(r.status_code, len(r.content), host + path)
                    open(r"C:\Users\chim to dan\Downloads\jb AI\sunwin_dump\_ext\\" + b + "_probe.json", "wb").write(r.content)
            except Exception as e:
                print("ERR", host + path, str(e)[:60])
