import requests
s = requests.Session(); s.headers["User-Agent"]="Mozilla/5.0"
base="https://web.sunwin.supplies/"
for p in ["bundles/lobby/config.3cfe8.json","bundles/lobby/index.3cfe8.js","bundles/config/","bundles/base/config.70499.json","bundles/base/index.70499.js","bundles/lobby/config.json","bundles/config.json","bundles/config/config.json","bundles/config/manifest.json"]:
    r=s.get(base+p,timeout=20); print(r.status_code,len(r.content),p, r.text[:80].replace("\n"," ") if len(r.content)<300 else "")
