import requests
s=requests.Session(); s.headers["User-Agent"]="Mozilla/5.0"
base="https://staticmt.net/bundles/aviator-3c41e5eec0f615b9e2442e0a29e3a4be/"
for v in ["import/02/02zmViuuRD0rXgDfOfnM8Z.3abe3.cconb","import/02/02zmViuuRD0rXgDfOfnM8Z.3abe3.json.cconb","import/02/02zmViuuRD0rXgDfOfnM8Z.3abe3/02zmViuuRD0rXgDfOfnM8Z.cconb","import/02/02zmViuuRD0rXgDfOfnM8Z.3abe3.bin.json"]:
    r=s.get(base+v,timeout=20);print(r.status_code,len(r.content),v,r.text[:40] if len(r.content)<100 else "")
for name, h in [("077d3268a","b25f2")]:
    for v in [f"import/07/{name}.{h}.json",f"import/07/{name}.{h}.cconb",f"import/07/{name}.{h}.bin"]:
        r=s.get(base+v,timeout=20);print(r.status_code,len(r.content),v)
