import json, os, sys, io, requests
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
p = r"C:\Users\chim to dan\Downloads\jb AI\sunwin_dump\assets\internal\config.50043.json"
os.makedirs(os.path.dirname(p), exist_ok=True)
r = requests.get("https://web.sunwin.supplies/assets/internal/config.50043.json", headers={"User-Agent": "Mozilla/5.0"}, timeout=30)
open(p, "wb").write(r.content)
c = json.loads(r.content)
print("packs", c.get("packs"))
print("versions.import", c["versions"]["import"][:20])
imp = c["versions"]["import"]
for i in range(0, min(len(imp), 10), 2):
    k = imp[i]
    print(k, c["uuids"][k] if isinstance(k, int) else "(str)", imp[i+1])
print("uuids[0..10]", c["uuids"][:10])
print("paths sample", list(c["paths"].items())[:6])
print("native versions", c["versions"]["native"][:14])
for i in range(0, min(len(c["versions"]["native"]), 12), 2):
    k = c["versions"]["native"][i]
    print("N", k, c["uuids"][k] if isinstance(k, int) else k, c["versions"]["native"][i+1])
print("importBase", c["importBase"], "nativeBase", c["nativeBase"], "extensionMap", c.get("extensionMap"))
