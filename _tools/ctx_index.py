import re, sys, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
t = open(r"C:\Users\chim to dan\Downloads\jb AI\sunwin_dump\assets\main\index.c1119.js", encoding="utf-8", errors="replace").read()
for kw in ["/bundles/", "downloadBundleConfig", "remoteManifestUrl", "pastebin", "azhkthg1", "bundleConfigFileName", "_bundleConfigFileName", "getBundle", "loadBundle", "127.0.0.1"]:
    print("=====", kw)
    for m in re.finditer(re.escape(kw), t):
        a = max(0, m.start()-220); b = min(len(t), m.end()+260)
        print(t[a:b].replace("\n", " "))
        print("--")
