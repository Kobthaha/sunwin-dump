import re, sys, io, os
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
base = r"C:\Users\chim to dan\Downloads\jb AI\sunwin_dump\staticmt\bundles"
def load(prefix, fname=None):
    d = [x for x in os.listdir(base) if x.startswith(prefix)][0]
    p = os.path.join(base, d)
    if fname is None:
        fname = [x for x in os.listdir(p) if x.startswith("index.") and x.endswith(".js")][0]
    return open(os.path.join(p, fname), encoding="utf-8", errors="replace").read()

t = load("base-c288")
print("LEN base", len(t))
for kw in ["suffix", "loginURL", "getLogin", "getUserInfoURL", "getRefreshToken", "getOTPURL", "getCheck", "IDdomainURL", "AppDomain", "domainURL", "loginUrl", "LoginURL"]:
    ms = list(re.finditer(re.escape(kw), t))
    print("=====", kw, len(ms))
    for m in ms[:4]:
        print(t[max(0, m.start()-160):m.end()+260].replace("\n", " ")[:420])
        print("--")
t2 = load("base-popup")
print("LEN popup", len(t2))
for kw in ["loginWebHash", "signature", "getHSK", "N.LogIn_Type", "LogIn_Type", "LoginWeb", "loginHash"]:
    ms = list(re.finditer(re.escape(kw), t2))
    print("=====", kw, len(ms))
    for m in ms[:3]:
        print(t2[max(0, m.start()-350):m.end()+350].replace("\n", " ")[:700])
        print("--")
