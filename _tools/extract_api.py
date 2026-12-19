import re, os, sys, io, json, collections
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
base = r"C:\Users\chim to dan\Downloads\jb AI\sunwin_dump\staticmt\bundles"
d = [x for x in os.listdir(base) if x.startswith("base-c288")][0]
t = open(os.path.join(base, d, "index.70499.js"), encoding="utf-8", errors="replace").read()
cmds = collections.OrderedDict()
# suffix+"cmd" patterns with function name context
for m in re.finditer(r'e\.([A-Za-z0-9_]+)=function\([^)]*\)\{([^}]{0,600}?)\}', t):
    fn, body = m.group(1), m.group(2)
    for c in re.findall(r'suffix\s*\+\s*"([A-Za-z0-9_\-]+)"', body):
        cmds.setdefault(c, fn)
    for c in re.findall(r'"([^"]*command=([A-Za-z0-9_\-]+)[^"]*)"', body):
        cmds.setdefault(c[1], fn)
for m in re.finditer(r'GlobalVariables[^;]{0,50}', t):
    pass
# global url constants like ee.XXX_URL="?command=name..."
for m in re.finditer(r'\.([A-Z0-9_]+_URL)="([^"]*command=([A-Za-z0-9_\-]+)[^"]*)"', t):
    cmds.setdefault(m.group(3), m.group(1))
# getXxxURL functions returning full URLs
for m in re.finditer(r'e\.(get[A-Za-z0-9_]+URL)=function\(\)\{([^}]{0,400}?)\}', t):
    fn, body = m.group(1), m.group(2)
    for c in re.findall(r'"([^"]{4,160})"', body):
        if "http" in c or "command" in c or "suffix" in body:
            pass
    urls = re.findall(r'"(https?://[^"]+|[^"]*command=[^"]+)"', body)
    for u in urls:
        if u not in cmds.values():
            cmds.setdefault(u[:120], fn)
print("commands:", len(cmds))
for k, v in cmds.items():
    print(f"{k}  <-  {v}")
# websocket urls
print("----WS----")
for w in sorted(set(re.findall(r'wss?://[^"\']+', t))):
    print(w)
print("----api hosts----")
for h in sorted(set(re.findall(r'https?://[A-Za-z0-9._-]+', t))):
    print(h)
