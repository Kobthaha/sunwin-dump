import json, sys, io, collections
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
root = r"C:\Users\chim to dan\Downloads\jb AI\sunwin_dump\staticmt"
m = json.load(open(root + r"\_manifest_import.json", encoding="utf-8"))
bad = [(k, v) for k, v in m.items() if v.get("status") not in (200, "cached")]
print("total", len(m), "bad", len(bad))
c = collections.Counter()
for k, v in bad:
    parts = k.split("/")
    kind = "index" if "/index." in k else ("config" if "/config." in k else "import")
    c[(kind, v.get("status"))] += 1
print(c)
by_bundle = collections.defaultdict(list)
for k, v in bad:
    by_bundle[k.split("/")[1]].append(k.split("/")[-1] + ":" + str(v.get("status")))
for b in list(by_bundle)[:12]:
    print(b[:45], len(by_bundle[b]), by_bundle[b][:4])
