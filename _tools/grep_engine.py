import re, sys, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
t = open(r"C:\Users\chim to dan\Downloads\jb AI\sunwin_dump\cocos-js\cc.5d74c.js", encoding="utf-8", errors="replace").read()
for k in ['cconb', 'importBase', '"versions"', '.import', 'getAssetInfo', 'bundleConfig', 'config.']:
    ms = list(re.finditer(re.escape(k), t))
    print("==", k, len(ms))
    for m in ms[:3]:
        print(t[max(0, m.start()-300):m.end()+300].replace("\n", " ")[:600])
        print("--")
