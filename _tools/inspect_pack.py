import json, os, sys, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
root = r"C:\Users\chim to dan\Downloads\jb AI\sunwin_dump\staticmt\bundles"
d = [x for x in os.listdir(root) if x.startswith("aviator-")][0]
c = json.load(open(os.path.join(root, d, "config.5b692.json"), encoding="utf-8"))
p = json.load(open(os.path.join(root, d, "import/07/077d3268a.b25f2.json"), encoding="utf-8"))
print(type(p), len(p))
print(json.dumps(p, ensure_ascii=False)[:600])
print("uuids 1,438,2:", c["uuids"][1], c["uuids"][438], c["uuids"][2])
print("paths sample:", list(c["paths"].items())[:8])
print("redirect", c["redirect"][:10])
print("scenes", c["scenes"], "len uuids", len(c["uuids"]), "len paths", len(c["paths"]))
print("import versions len", len(c["versions"]["import"]), "native len", len(c["versions"]["native"]))
