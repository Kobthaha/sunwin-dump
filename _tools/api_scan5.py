import re, os, sys, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
base = r"C:\Users\chim to dan\Downloads\jb AI\sunwin_dump\staticmt\bundles"
d = [x for x in os.listdir(base) if x.startswith("base-c288")][0]
t = open(os.path.join(base, d, "index.70499.js"), encoding="utf-8", errors="replace").read()
for kw in ["IDdomainURL=", "SAdomainURL=", "suffix=", "CTTDomain", "CTTDomainURL", "hw", "getHSK=", "brand=", "getBrand", "game-config", "swebv", "getMainDomain"]:
    ms = list(re.finditer(re.escape(kw), t))
    print("=====", kw, len(ms))
    for m in ms[:3]:
        print(t[max(0, m.start()-220):m.end()+260].replace("\n", " ")[:480])
        print("--")
