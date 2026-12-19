import requests
s=requests.Session(); s.headers["User-Agent"]="Mozilla/5.0"
b="https://web.sunwin.supplies/assets/resources/"
u="dcwOibWelAyY1T3Zfi86ub"; h="2c435"
for p in [f"import/dc/{u}.95f83.json", f"import/dc/{u}.95f83.bin", f"native/dc/{u}.{h}.bin", f"native/dc/{u}.{h}.txt", f"native/dc/{u}.{h}.pem", f"native/dc/{u}.{h}.crt", f"native/dc/{u}.{h}", f"native/dc/{u}.{h}/cacert", f"native/dc/{u}.{h}/cacert.pem", f"native/dc/{u}.{h}/cacert.txt"]:
    r=s.get(b+p,timeout=20); print(r.status_code,len(r.content),p)
