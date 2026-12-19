#!/usr/bin/env python3
"""Local Sunwin web server.

Serves the mirrored client from ./ at /sunwin-dump/ and relays the real Sunwin
HTTP/WebSocket API through the same origin. That keeps the native login/register
popups and every game bundle talking to the real backend without CORS blocking
them, while all static bundles are loaded from the mirror first.

Usage:
    python server.py [port]          # default 8090

Endpoints:
    /sunwin-dump/...                 mirrored client, missing files fall back to origin
    /__sunwin_proxy?url=<http(s)>    same-origin HTTP relay
    /__sunwin_ws?url=<ws(s)>         raw WebSocket relay (TLS upstream, binary safe)
    /__sunwin_health                 JSON health probe
"""

from __future__ import annotations

import mimetypes
import os
import socket
import ssl
import sys
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, unquote, urlsplit

import requests

ROOT = os.path.dirname(os.path.abspath(__file__))
PREFIX = "/sunwin-dump/"
ORIGIN_SITE = "https://web.sunwin.supplies"

HOP_BY_HOP = {
    "connection", "keep-alive", "proxy-authenticate", "proxy-authorization",
    "te", "trailer", "transfer-encoding", "upgrade",
}
RESPONSE_SKIP = HOP_BY_HOP | {
    "content-encoding", "content-length", "set-cookie",
}

STATIC_FALLBACKS = (
    ("staticmt/", "https://staticmt.net/"),
    ("", ORIGIN_SITE + "/"),
)

MIME_OVERRIDES = {
    ".js": "text/javascript; charset=utf-8",
    ".mjs": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".wasm": "application/wasm",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".gif": "image/gif",
    ".mp3": "audio/mpeg",
    ".mp4": "video/mp4",
    ".webm": "video/webm",
    ".plist": "application/xml",
    ".atlas": "text/plain; charset=utf-8",
    ".bin": "application/octet-stream",
    ".cconb": "application/octet-stream",
}

_fallback_cache: dict[str, tuple[bytes, str, int]] = {}
_fallback_lock = threading.Lock()
_FALLBACK_CACHE_LIMIT = 64 * 1024 * 1024
_fallback_cached_bytes = 0


def log(*parts):
    print(time.strftime("[%H:%M:%S]"), *parts, flush=True)


def mime_for(path: str, header_value: str | None = None) -> str:
    if header_value:
        return header_value
    ext = os.path.splitext(path)[1].lower()
    if ext in MIME_OVERRIDES:
        return MIME_OVERRIDES[ext]
    guessed, _ = mimetypes.guess_type(path)
    return guessed or "application/octet-stream"


def safe_rel_path(url_path: str) -> str | None:
    """Return a path relative to ROOT under ROOT or None when it escapes."""
    if not url_path.startswith(PREFIX):
        return None
    rel = unquote(url_path[len(PREFIX):])
    rel = rel.replace("\\", "/").lstrip("/")
    target = os.path.normpath(os.path.join(ROOT, rel))
    if target != ROOT and not target.startswith(ROOT + os.sep):
        return None
    return target


def fetch_fallback(rel: str):
    """Fetch a file the mirror does not have. Returns (bytes, content_type, status)."""
    global _fallback_cached_bytes
    rel_clean = rel.replace("\\", "/").lstrip("/")
    with _fallback_lock:
        cached = _fallback_cache.get(rel_clean)
    if cached is not None:
        return cached

    last_status = 404
    for prefix, base in STATIC_FALLBACKS:
        if not rel_clean.startswith(prefix):
            continue
        upstream_path = rel_clean[len(prefix):] if prefix else rel_clean
        upstream = base + upstream_path
        try:
            r = requests.get(upstream, timeout=25, headers={"User-Agent": "Mozilla/5.0"})
        except Exception as exc:  # noqa: BLE001
            log("fallback error", upstream, exc)
            continue
        if r.status_code == 200 and r.content:
            ctype = mime_for(upstream_path, r.headers.get("Content-Type"))
            result = (r.content, ctype, 200)
            with _fallback_lock:
                if _fallback_cached_bytes + len(r.content) <= _FALLBACK_CACHE_LIMIT:
                    _fallback_cache[rel_clean] = result
                    _fallback_cached_bytes += len(r.content)
            return result
        last_status = r.status_code
    return None, None, last_status


def relay_socket(src: socket.socket, dst: socket.socket, done: threading.Event):
    try:
        while True:
            chunk = src.recv(65536)
            if not chunk:
                break
            dst.sendall(chunk)
    except OSError:
        pass
    finally:
        done.set()
        for sock in (src, dst):
            try:
                sock.shutdown(socket.SHUT_RDWR)
            except OSError:
                pass


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    server_version = "SunwinLocal/1.0"

    def log_message(self, fmt, *args):  # noqa: A003
        log(self.address_string(), fmt % args)

    # ---------- helpers ----------

    def send_cors(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "*")
        self.send_header("Access-Control-Expose-Headers", "*")
        self.send_header("Access-Control-Max-Age", "600")

    def send_bytes(self, status: int, body: bytes, content_type: str, extra: dict | None = None):
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-cache")
        for key, value in (extra or {}).items():
            self.send_header(key, value)
        self.end_headers()
        if self.command != "HEAD" and body:
            self.wfile.write(body)

    # ---------- OPTIONS ----------

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_cors()
        self.send_header("Content-Length", "0")
        self.end_headers()

    # ---------- GET / HEAD ----------

    def do_GET(self):
        parsed = urlsplit(self.path)
        path = parsed.path

        if path == "/__sunwin_health":
            self.send_bytes(200, b'{"ok":true,"mode":"proxy"}', "application/json; charset=utf-8", {"Access-Control-Allow-Origin": "*"})
            return
        if path == "/__sunwin_ws":
            self.handle_websocket(parsed)
            return
        if path == "/__sunwin_proxy":
            self.handle_http_proxy(parsed, None)
            return
        if path in ("/", "/sunwin-dump"):
            self.send_response(302)
            self.send_header("Location", PREFIX)
            self.send_header("Content-Length", "0")
            self.end_headers()
            return
        if path.startswith(PREFIX):
            self.serve_static(path)
            return
        self.send_bytes(404, b"not found", "text/plain; charset=utf-8")

    def do_HEAD(self):
        self.do_GET()

    # ---------- POST/PUT/PATCH/DELETE ----------

    def do_POST(self):
        parsed = urlsplit(self.path)
        if parsed.path == "/__sunwin_proxy":
            self.handle_http_proxy(parsed, self.read_body())
            return
        self.send_bytes(404, b"not found", "text/plain; charset=utf-8")

    def do_PUT(self):
        self.do_POST()

    def do_PATCH(self):
        self.do_POST()

    def do_DELETE(self):
        self.do_POST()

    def read_body(self) -> bytes:
        try:
            length = int(self.headers.get("Content-Length") or "0")
        except ValueError:
            length = 0
        if length <= 0:
            return b""
        return self.rfile.read(length)

    # ---------- static mirror ----------

    def serve_static(self, url_path: str):
        target = safe_rel_path(url_path)
        if target is None:
            self.send_bytes(403, b"forbidden", "text/plain; charset=utf-8")
            return
        rel = os.path.relpath(target, ROOT).replace("\\", "/")

        if os.path.isdir(target):
            index = os.path.join(target, "index.html")
            if os.path.isfile(index):
                target = index
            else:
                self.send_bytes(404, b"not found", "text/plain; charset=utf-8")
                return

        if os.path.isfile(target):
            try:
                with open(target, "rb") as fh:
                    body = fh.read()
            except OSError as exc:
                self.send_bytes(500, str(exc).encode(), "text/plain; charset=utf-8")
                return
            ctype = mime_for(target)
            if target.endswith(".html"):
                ctype = "text/html; charset=utf-8"
            self.send_bytes(200, body, ctype)
            return

        # Not mirrored locally: fall back to staticmt.net for bundles, else the
        # original web client host.
        log("mirror miss -> fallback", rel)
        body, ctype, status = fetch_fallback(rel)
        if body is None:
            self.send_bytes(status if 400 <= status < 600 else 404, b"not found", "text/plain; charset=utf-8")
            return
        self.send_bytes(200, body, ctype)

    # ---------- HTTP API relay ----------

    def handle_http_proxy(self, parsed, body: bytes | None):
        query = parse_qs(parsed.query)
        target = (query.get("url") or [""])[0]
        if not target:
            self.send_bytes(400, b'{"error":"missing url"}', "application/json; charset=utf-8", {"Access-Control-Allow-Origin": "*"})
            return
        parts = urlsplit(target)
        if parts.scheme not in ("http", "https") or not parts.netloc:
            self.send_bytes(400, b'{"error":"bad url"}', "application/json; charset=utf-8", {"Access-Control-Allow-Origin": "*"})
            return
        if self.command in ("POST", "PUT", "PATCH") and body is None:
            body = self.read_body()

        headers = {}
        for key, value in self.headers.items():
            lk = key.lower()
            if lk in HOP_BY_HOP or lk in ("host", "content-length", "origin", "referer", "accept-encoding"):
                continue
            headers[key] = value
        headers["Origin"] = ORIGIN_SITE
        headers["Referer"] = ORIGIN_SITE + "/"
        headers.setdefault("Accept-Encoding", "gzip, deflate")

        try:
            upstream = requests.request(
                self.command,
                target,
                headers=headers,
                data=body if body else None,
                timeout=45,
                allow_redirects=True,
            )
        except Exception as exc:  # noqa: BLE001
            log("proxy error", target[:140], exc)
            payload = ('{"error":"upstream failed","detail":' + repr(str(exc)) + "}").encode()
            self.send_bytes(502, payload, "application/json; charset=utf-8", {"Access-Control-Allow-Origin": "*"})
            return

        resp_headers = {"Access-Control-Allow-Origin": "*", "Access-Control-Expose-Headers": "*"}
        ctype = upstream.headers.get("Content-Type")
        if ctype:
            resp_headers["Content-Type"] = ctype
        for key in ("location", "x-request-id"):
            if upstream.headers.get(key):
                resp_headers[key] = upstream.headers[key]
        self.send_response(upstream.status_code)
        self.send_header("Content-Length", str(len(upstream.content)))
        self.send_header("Cache-Control", "no-store")
        for key, value in resp_headers.items():
            self.send_header(key, value)
        self.end_headers()
        if self.command != "HEAD" and upstream.content:
            self.wfile.write(upstream.content)

    # ---------- WebSocket raw relay ----------

    def handle_websocket(self, parsed):
        query = parse_qs(parsed.query)
        target = (query.get("url") or [""])[0]
        parts = urlsplit(target)
        if parts.scheme not in ("ws", "wss") or not parts.hostname:
            self.send_bytes(400, b"bad websocket url", "text/plain; charset=utf-8")
            return

        host = parts.hostname
        port = parts.port or (443 if parts.scheme == "wss" else 80)
        path = parts.path or "/"
        if parts.query:
            path += "?" + parts.query

        key = self.headers.get("Sec-WebSocket-Key", "")
        version = self.headers.get("Sec-WebSocket-Version", "13")
        ws_protocol = self.headers.get("Sec-WebSocket-Protocol")
        ws_extensions = self.headers.get("Sec-WebSocket-Extensions")
        ua = self.headers.get("User-Agent", "Mozilla/5.0")

        lines = [
            f"GET {path} HTTP/1.1",
            f"Host: {host}" + (f":{port}" if port not in (80, 443) else ""),
            "Upgrade: websocket",
            "Connection: Upgrade",
            f"Sec-WebSocket-Key: {key}",
            f"Sec-WebSocket-Version: {version}",
            f"Origin: {ORIGIN_SITE}",
            f"User-Agent: {ua}",
        ]
        if ws_protocol:
            lines.append(f"Sec-WebSocket-Protocol: {ws_protocol}")
        if ws_extensions:
            lines.append(f"Sec-WebSocket-Extensions: {ws_extensions}")
        handshake = ("\r\n".join(lines) + "\r\n\r\n").encode("latin-1")

        upstream_sock = None
        try:
            raw = socket.create_connection((host, port), timeout=15)
            if parts.scheme == "wss":
                ctx = ssl.create_default_context()
                upstream_sock = ctx.wrap_socket(raw, server_hostname=host)
            else:
                upstream_sock = raw
            upstream_sock.settimeout(None)
            upstream_sock.sendall(handshake)

            response = b""
            while b"\r\n\r\n" not in response:
                chunk = upstream_sock.recv(8192)
                if not chunk:
                    break
                response += chunk
            header_end = response.find(b"\r\n\r\n")
            if header_end < 0:
                raise ConnectionError("upstream closed before websocket handshake")
            header_bytes = response[:header_end + 4]
            leftover = response[header_end + 4:]
            status_line = header_bytes.split(b"\r\n", 1)[0]
            if b" 101 " not in status_line:
                log("ws upstream rejected", target[:120], status_line[:80])
                self.connection.sendall(header_bytes)
                self.close_connection = True
                upstream_sock.close()
                return
        except Exception as exc:  # noqa: BLE001
            log("ws connect error", target[:120], exc)
            if upstream_sock is not None:
                try:
                    upstream_sock.close()
                except OSError:
                    pass
            payload = f"HTTP/1.1 502 Bad Gateway\r\nContent-Length: 0\r\nConnection: close\r\n\r\n".encode()
            try:
                self.connection.sendall(payload)
            except OSError:
                pass
            self.close_connection = True
            return

        client_sock = self.connection
        client_sock.settimeout(None)
        try:
            client_sock.sendall(header_bytes)
            if leftover:
                client_sock.sendall(leftover)
        except OSError:
            upstream_sock.close()
            self.close_connection = True
            return

        done = threading.Event()
        t = threading.Thread(target=relay_socket, args=(client_sock, upstream_sock, done), daemon=True)
        t.start()
        relay_socket(upstream_sock, client_sock, done)
        t.join(timeout=2)
        for sock in (client_sock, upstream_sock):
            try:
                sock.close()
            except OSError:
                pass
        self.close_connection = True


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8090
    server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    server.daemon_threads = True
    log(f"Sunwin local server on http://127.0.0.1:{port}{PREFIX}")
    log("native auth + real game API relayed through same origin")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
