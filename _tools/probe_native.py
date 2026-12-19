import json, os, sys, io, requests
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
root = r"C:\Users\chim to dan\Downloads\jb AI\sunwin_dump\staticmt\bundles"
d = [x for x in os.listdir(root) if x.startswith("cc30-tuthanthu")][0]
P = os.path.join(root, d)
cf = [x for x in os.listdir(P) if x.startswith("config.")][0]
c = json.load(open(os.path.join(P, cf), encoding="utf-8"))
print("dir", d, "name", c["name"], "config", cf)
nat = c["versions"]["native"]
uuids = c["uuids"]
COMP = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"
def expand(u):
    if len(u) == 22:
        out = []
        for i in range(2, 22, 4):
            n = [COMP.index(ch) for ch in u[i:i+4]]
            out += [((n[0]<<2)|(n[1]>>4))&255, ((n[1]<<4)|(n[2]>>2))&255, ((n[2]<<6)|n[3])&255]
        raw = (u[:2] + bytes(out).hex())[:32]
        return f"{raw[:8]}-{raw[8:12]}-{raw[12:16]}-{raw[16:20]}-{raw[20:]}"
    return u
s = requests.Session(); s.headers["User-Agent"] = "Mozilla/5.0"
for i in range(0, min(8, len(nat)-1), 2):
    idx, h = nat[i], nat[i+1]
    raw = uuids[idx] if isinstance(idx, int) else idx
    eu = expand(raw)
    rel = f"{d}/native/{eu[:2]}/{eu}.{h}"
    print("pair", idx, raw, "->", eu, h)
    for ext in ["png", "bin", "json", "plist", "mp3", "jpg"]:
        r = s.get("https://staticmt.net/bundles/" + rel + "." + ext, timeout=20)
        print("   ", r.status_code, len(r.content), ext)
