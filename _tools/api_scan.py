import re, sys, io, json
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
p = r"C:\Users\chim to dan\Downloads\jb AI\sunwin_dump\src\chunks\bundle.36b5f.js"
t = open(p, encoding="utf-8", errors="replace").read()
print("LEN", len(t))
print("----URLS----")
for u in sorted(set(re.findall(r'https?://[A-Za-z0-9._~:/?#\[\]@!$&\'()*+,;=%-]+', t))):
    if len(u) < 200:
        print(u)
print("----KEY STRINGS----")
for kw in ["login", "Login", "LOGIN", "password", "username", "socket.io", "io.connect", "token", "api.", "auth", "register", "game-network"]:
    ms = list(re.finditer(kw, t))
    print("==", kw, len(ms))
    for m in ms[:2]:
        print(t[max(0, m.start()-120):m.end()+160].replace("\n", " ")[:320])
        print("--")
