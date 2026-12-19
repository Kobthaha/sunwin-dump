import re, sys, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
t = open(r"C:\Users\chim to dan\Downloads\jb AI\sunwin_dump\cocos-js\cc.5d74c.js", encoding="utf-8", errors="replace").read()
pats = [r'config\."', r'"config"', r'\.json"', r'"\.json"', r'index\.', r'"\.js"', r'getBundleInfo', r'loadBundle', r'versions']
for p in pats:
    ms = list(re.finditer(p, t))
    print("==", p, len(ms))
    for m in ms[:4]:
        s = t[max(0, m.start()-220):m.end()+260].replace("\n", " ")
        print(s[:480]); print("--")
