import re, sys, io, os
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
root = r"C:\Users\chim to dan\Downloads\jb AI\sunwin_dump"
files = [r"src\chunks\bundle.36b5f.js", r"assets\main\index.c1119.js", r"assets\main\config.c1119.json"]
pat = re.compile(r"""(https?:)?//[A-Za-z0-9._-]+(?::\d+)?(?:/[A-Za-z0-9._~%!$&'()*+,;=:@/-]*)?|["'](/[A-Za-z0-9._/-]*(?:bundle|remote|assets|res|cdn|socket|api|ws)[A-Za-z0-9._/?=&-]*)["']""")
seen = set()
for rel in files:
    p = os.path.join(root, rel)
    t = open(p, encoding="utf-8", errors="replace").read()
    print("=====", rel, len(t))
    for m in pat.finditer(t):
        u = m.group(0)
        if u in seen: continue
        seen.add(u)
        if any(k in u.lower() for k in ("w3.org","schemas","github","npmjs","cocos","googleapis","gstatic","polyfill","mozilla")):
            continue
        print(u[:220])
print("----loadBundle mentions----")
t = open(os.path.join(root, files[0]), encoding="utf-8", errors="replace").read()
for m in re.finditer(r"loadBundle\([^)]{0,160}\)", t):
    print(m.group(0)[:200])
print("----bundle path strings----")
for m in set(re.findall(r"""["'][^"']*(?:assets/bundle|/bundle/|remote/|remoteAssets|bundleRoot|config\.json)[^"']*["']""", t)):
    print(m[:220])
