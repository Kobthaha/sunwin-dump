import re, sys, io, os
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
base = r"C:\Users\chim to dan\Downloads\jb AI\sunwin_dump\staticmt\bundles"
targets = []
for d in os.listdir(base):
    if d.startswith(("lobby-", "base-", "sportbook-", "aviator-", "cc30-sicbo")):
        p = os.path.join(base, d)
        for f in os.listdir(p):
            if f.startswith("index.") and f.endswith(".js"):
                targets.append(os.path.join(p, f))
urlre = re.compile(r'["\'](/(?:api|v\d|auth|login|user|game|wallet|transaction|bank|card|lobby|member|account)[A-Za-z0-9_/{}-]*)["\']')
hostre = re.compile(r'https?://[A-Za-z0-9._-]+(?:/[A-Za-z0-9._/-]*)?')
for p in targets:
    t = open(p, encoding="utf-8", errors="replace").read()
    print("=====", os.path.basename(os.path.dirname(p))[:45], os.path.basename(p), len(t))
    hs = sorted(set(hostre.findall(t)))
    print(" hosts:", [h for h in hs if not any(x in h for x in ("w3.org", "github", "npmjs", "cocos", "googleapis"))][:15])
    paths = sorted(set(urlre.findall(t)))
    print(" paths:", paths[:40])
    for kw in ["login", "Login", "password", "register"]:
        ms = list(re.finditer(kw, t))
        if ms: print(" kw", kw, len(ms), "|", t[max(0, ms[0].start()-80):ms[0].end()+120].replace("\n", " ")[:220])
