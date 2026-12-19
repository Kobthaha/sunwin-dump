#!/usr/bin/env python3
"""Mirror web.sunwin.supplies client tree: html, sw, css, systemjs chunks, cocos assets."""
import hashlib, json, os, re, sys, time
from urllib.parse import urljoin, urlparse, unquote
import requests

ROOT = "https://web.sunwin.supplies/"
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "sunwin_dump")
UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36")
HOSTS = {"web.sunwin.supplies", "sunwin.supplies", "play.sun.win"}

session = requests.Session()
session.headers.update({"User-Agent": UA, "Accept": "*/*", "Accept-Language": "vi-VN,vi;q=0.9,en;q=0.8"})

manifest = {}
queue = []
seen = set()

def enqueue(url, kind, referer=None):
    url = url.split("#")[0]
    if not url or url.startswith(("data:", "blob:", "javascript:", "mailto:", "tel:")):
        return
    if url.startswith("//"):
        url = "https:" + url
    if url.startswith(("http://", "https://")):
        p = urlparse(url)
        if p.hostname not in HOSTS:
            manifest.setdefault(url, {"status": "external", "kind": kind, "referer": referer})
            return
    else:
        url = urljoin(ROOT, url)
    if url in seen:
        return
    seen.add(url)
    queue.append((url, kind, referer))

def local_path(url):
    p = urlparse(url)
    path = unquote(p.path).lstrip("/")
    if not path:
        path = "index.html"
    if path.endswith("/"):
        path += "index.html"
    if p.query:
        base, _, q = path.rpartition("/")
        # keep query variant distinct, filesystem-safe
        qsafe = re.sub(r"[^A-Za-z0-9._=-]", "_", p.query)[:60]
        path = (base + "/" if base else "") + path.rsplit("/", 1)[-1] + "__" + qsafe
    return os.path.join(OUT, *path.split("/"))

REL_RE = re.compile(r"""(?:src|href)\s*=\s*["']([^"']+)["']""", re.I)
SW_RE = re.compile(r"""["']([^"']+\.(?:js|css|json|png|jpg|jpeg|webp|gif|svg|mp3|ogg|wav|bin|plist|atlas|ttf|woff2?|html))["']""", re.I)

def scan_html(text, base):
    for m in REL_RE.finditer(text):
        enqueue(urljoin(base, m.group(1)), "html-ref", base)

def scan_js(text, base):
    # SystemJS chunk map / loader refs / assets
    for m in re.finditer(r"""['"]((?:\.{0,2}/)?(?:src|lib|assets|fav_icons|remote|chunks?)[^'"]+\.(?:js|json|css|png|jpg|webp|mp3|ogg|wav|bin|plist|atlas|ttf|woff2?))['"]""", text):
        enqueue(urljoin(base, m.group(1)), "js-ref", base)
    for m in re.finditer(r"""['"]([^'"]+\.(?:js|json|png|jpg|webp|mp3|ogg|wav|bin|plist|atlas|ttf|woff2?))['"]""", text):
        cand = m.group(1)
        if cand.startswith(("http", "//", "data:")) or "/" not in cand:
            continue
        enqueue(urljoin(base, cand), "js-ref", base)
    # bare module names in import map style keys used by System.import
    for m in re.finditer(r"""System\.import\(\s*['"]([^'"]+)['"]""", text):
        enqueue(urljoin(base, m.group(1)), "system-import", base)

def scan_css(text, base):
    for m in re.finditer(r"""url\(\s*['"]?([^'")]+)['"]?\s*\)""", text):
        u = m.group(1)
        if u.startswith("data:"):
            continue
        enqueue(urljoin(base, u), "css-ref", base)

def process(url, body, ctype, referer):
    text = body.decode("utf-8", "replace")
    low = url.lower()
    if low.endswith((".html", "/")) or "text/html" in ctype:
        scan_html(text, url)
    elif low.endswith((".js", ".mjs")) or "javascript" in ctype:
        scan_js(text, url)
    elif low.endswith(".css") or "text/css" in ctype:
        scan_css(text, url)
    elif low.endswith(".json") and "import-map" in low:
        try:
            data = json.loads(text)
            imports = data.get("imports", {})
            for k, v in imports.items():
                if isinstance(v, str) and v.startswith((".", "/", "http")):
                    enqueue(urljoin(url, v), "import-map", url)
        except Exception as e:
            print("  import-map parse err", e)

def fetch(url, kind, referer):
    try:
        r = session.get(url, timeout=40, allow_redirects=True)
        rec = {"status": r.status_code, "kind": kind, "bytes": len(r.content),
               "ctype": r.headers.get("content-type", ""), "referer": referer}
        if r.ok:
            path = local_path(url)
            os.makedirs(os.path.dirname(path), exist_ok=True)
            with open(path, "wb") as f:
                f.write(r.content)
            rec["sha256"] = hashlib.sha256(r.content).hexdigest()
            rec["saved"] = os.path.relpath(path, os.path.dirname(OUT)).replace("\\", "/")
            process(url, r.content, rec["ctype"], url)
        manifest[url] = rec
        print(f"{r.status_code} {len(r.content):>9} {kind:<14} {url}")
    except Exception as e:
        manifest[url] = {"status": "ERR", "kind": kind, "error": str(e), "referer": referer}
        print(f"ERR {kind:<14} {url} :: {e}")

def main():
    os.makedirs(OUT, exist_ok=True)
    seeds = [ROOT, urljoin(ROOT, "sw.js"), urljoin(ROOT, "style.e598y.css"),
             urljoin(ROOT, "fav_icons/site.webmanifest"), urljoin(ROOT, "src/import-map.6f179.json")]
    for s in seeds:
        enqueue(s, "seed")
    # also pre-seed root-referenced files from the already-downloaded copy
    root_html = os.path.join(os.path.dirname(OUT), "sunwin_root.html")
    if os.path.exists(root_html):
        with open(root_html, "r", encoding="utf-8", errors="replace") as f:
            scan_html(f.read(), ROOT)
    n = 0
    while queue:
        url, kind, referer = queue.pop(0)
        n += 1
        if n > 1200:
            print("cap hit, stopping")
            break
        fetch(url, kind, referer)
    mpath = os.path.join(OUT, "_manifest.json")
    with open(mpath, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=1, ensure_ascii=False)
    ok = sum(1 for v in manifest.values() if v.get("status") == 200)
    ext = sum(1 for v in manifest.values() if v.get("status") == "external")
    print(f"\nDONE ok={ok} external={ext} total={len(manifest)} -> {OUT}")

if __name__ == "__main__":
    main()
