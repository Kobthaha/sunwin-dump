import json, sys, io, os
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
root = r"C:\Users\chim to dan\Downloads\jb AI\sunwin_dump\staticmt\bundles"
d = [x for x in os.listdir(root) if x.startswith("lobby-")][0]
c = json.load(open(os.path.join(root, d, "config.685ac.json"), encoding="utf-8"))
print("name", c["name"], "importBase", c["importBase"], "nativeBase", c["nativeBase"], "extensionMap", c["extensionMap"])
print("uuids[203]", c["uuids"][203])
print("packs", list(c["packs"].keys()))
print("versions.import", c["versions"]["import"])
vn = c["versions"]["native"]
print("versions.native", vn[:24])
for idx, h in zip(vn[0::2], vn[1::2]):
    print(idx, c["uuids"][idx], h)
print("paths first 6", list(c["paths"].items())[:6])
print("types", c["types"])
