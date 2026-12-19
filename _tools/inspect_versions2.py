import json, os, sys, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
root = r"C:\Users\chim to dan\Downloads\jb AI\sunwin_dump\staticmt\bundles"
for d in sorted(os.listdir(root)):
    p = os.path.join(root, d)
    if not os.path.isdir(p): continue
    cfgs = [x for x in os.listdir(p) if x.startswith("config.") and x.endswith(".json")]
    if not cfgs: continue
    try: c = json.load(open(os.path.join(p, cfgs[0]), encoding="utf-8"))
    except Exception as e: print("BADJSON", d, e); continue
    v = c.get("versions") or {}
    for nm in ("import", "native"):
        arr = v.get(nm) or []
        bad = any(not isinstance(arr[i], int) for i in range(0, len(arr) - 1, 2)) or len(arr) % 2 == 1
        if bad: print("ODD", d[:50], nm, len(arr), arr[:10])
