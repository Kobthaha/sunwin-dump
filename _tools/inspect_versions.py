import json, os, sys, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
root = r"C:\Users\chim to dan\Downloads\jb AI\sunwin_dump\staticmt\bundles"
for d in sorted(os.listdir(root)):
    p = os.path.join(root, d)
    if not os.path.isdir(p): continue
    cfgs = [x for x in os.listdir(p) if x.startswith("config.") and x.endswith(".json")]
    if not cfgs: continue
    c = json.load(open(os.path.join(p, cfgs[0]), encoding="utf-8"))
    imp = c.get("versions", {}).get("import", [])
    nat = c.get("versions", {}).get("native", [])
    for nm, arr in [("import", imp), ("native", nat)]:
        odd = [x for i, x in enumerate(arr) if isinstance(x, bool) or not isinstance(x, (int, str))]
        types = set(type(x).__name__ for x in arr)
        pattern = "".join("I" if isinstance(x, int) else ("S" if isinstance(x, str) else "O") for x in arr[:10])
        if pattern not in ("ISISISISIS",) and arr:
            print(d, nm, "types", types, "pattern", pattern, "sample", arr[:8])
