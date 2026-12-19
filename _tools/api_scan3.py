import re, sys, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
base = r"C:\Users\chim to dan\Downloads\jb AI\sunwin_dump\staticmt\bundles"
import os
d = [x for x in os.listdir(base) if x.startswith("base-c288")][0]
t = open(os.path.join(base, d, "index.70499.js"), encoding="utf-8", errors="replace").read()
print("LEN", len(t))
for kw in ["doAuthen", "loginWebHash", "authenLogin", "GameHTTPNetwork", "api100", "api.", "httpRequest", "sendPOST", "sendGET", "XMLHttpRequest", "fetch(", "command=", "gameapi/", "getUserInfo", "token", "authorization"]:
    ms = list(re.finditer(re.escape(kw), t))
    print("=====", kw, len(ms))
    for m in ms[:3]:
        print(t[max(0, m.start()-200):m.end()+300].replace("\n", " ")[:520])
        print("--")
