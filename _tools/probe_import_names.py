import requests, json, sys, io, os
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
root = r"C:\Users\chim to dan\Downloads\jb AI\sunwin_dump\staticmt\bundles"
d = [x for x in os.listdir(root) if x.startswith("aviator-")][0]
c = json.load(open(os.path.join(root, d, f"config.5b692.json"), encoding="utf-8"))
print("importBase", c["importBase"], "nativeBase", c["nativeBase"], "name", c["name"], "extensionMap", c["extensionMap"])
imp = c["versions"]["import"]
uuids = c["uuids"]
print(imp[:16])
pairs = [(imp[i], imp[i+1]) for i in range(0, len(imp)-1, 2)]
print("pairs", pairs[:8])
print("uuids for pairs", [(uuids[i] if isinstance(i,int) else i) for i,_ in pairs[:8]])
p0 = pairs[0]
u = uuids[p0[0]] if isinstance(p0[0], int) else p0[0]
h = p0[1]
print("first u", u, "h", h)
COMP = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"
def expand(uc):
    if len(uc) == 22:
        out = []
        for i in range(2, 22, 4):
            chunk = uc[i:i+4]
            nums = [COMP.index(ch) for ch in chunk]
            out.append(((nums[0] << 2) | (nums[1] >> 4)) & 0xFF)
            out.append(((nums[1] << 4) | (nums[2] >> 2)) & 0xFF)
            out.append(((nums[2] << 6) | nums[3]) & 0xFF)
        raw = uc[:2] + bytes(out).hex()
        raw = raw[:32]
        return f"{raw[:8]}-{raw[8:12]}-{raw[12:16]}-{raw[16:20]}-{raw[20:]}"
    return uc
eu = expand(u)
print("expanded", eu)
s = requests.Session(); s.headers["User-Agent"] = "Mozilla/5.0"
base = f"https://staticmt.net/bundles/{d}/"
variants = [
    f"import/{u[:2]}/{u}.{h}.json", f"import/{u[:2]}/{u}.{h}.bin",
    f"import/{u[:2]}/{u}.json", f"import/{u[:2]}/{u}.bin",
    f"import/{eu[:2]}/{eu}.{h}.json", f"import/{eu[:2]}/{eu}.{h}.bin",
    f"import/{eu[:2]}/{eu}.json", f"import/{eu[:2]}/{eu}.bin",
    f"import/{u[:2]}/{u}.{h}", f"import/{eu[:2]}/{eu}.{h}",
    f"import/{u}.{h}.json", f"import/{u}.json",
]
for v in variants:
    r = s.get(base + v, timeout=20)
    print(r.status_code, len(r.content), v)
# also list pack keys
print("packs", list(c["packs"].keys()), "scenes", c.get("scenes"))
