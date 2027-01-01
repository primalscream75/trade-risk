#!/usr/bin/env python3
"""Static, offline-only loopback trial for TradeRisk RC61. No storage or API."""
import argparse
import hashlib
import json
import pathlib
import re
import socket
import sys
import threading
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

ROOT = pathlib.Path(__file__).resolve().parent
CSP = ("default-src 'none'; script-src 'self' 'unsafe-inline'; "
       "style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; "
       "connect-src 'self'; worker-src 'self' blob:; manifest-src 'self'; "
       "font-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
MIME = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
        ".json": "application/json; charset=utf-8", ".png": "image/png"}

def load_assets():
    manifest = json.loads((ROOT / "ASSET-MANIFEST.json").read_text(encoding="utf-8"))
    if manifest.get("schema") != "trade-risk-local-trial-assets-v1":
        raise ValueError("invalid asset manifest")
    declared = manifest.get("assets")
    app = ROOT / "app"
    if not isinstance(declared, dict) or not app.is_dir() or app.is_symlink():
        raise ValueError("missing app folder or invalid manifest")
    if set(p.name for p in app.iterdir()) != set(declared):
        raise ValueError("unexpected/missing asset; re-extract the original ZIP")
    assets = {}
    for name, spec in declared.items():
        if not re.fullmatch(r"[A-Za-z0-9_.-]+", name) or name.startswith("."):
            raise ValueError("invalid asset path")
        file = app / name
        if file.is_symlink() or not file.is_file() or file.suffix not in MIME:
            raise ValueError("invalid asset file")
        data = file.read_bytes()
        if len(data) != spec["bytes"] or hashlib.sha256(data).hexdigest() != spec["sha256"]:
            raise ValueError("asset hash mismatch; re-extract the original ZIP")
        assets["/" + name] = (MIME[file.suffix], data)
    assets["/"] = assets["/index.html"]
    return assets

class LoopbackServer(ThreadingHTTPServer):
    address_family = socket.AF_INET
    allow_reuse_address = False
    daemon_threads = True
    def server_bind(self):
        # Windows: request exclusive bind, where available; never permit reuse.
        if hasattr(socket, "SO_EXCLUSIVEADDRUSE"):
            self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        super().server_bind()
    def get_request(self):
        conn, addr = super().get_request()
        conn.settimeout(5)
        return conn, addr

class Handler(BaseHTTPRequestHandler):
    server_version = "TradeRiskLocalTrial"
    sys_version = ""
    protocol_version = "HTTP/1.0"
    def log_message(self, *_args):
        pass  # Never record input, paths, filenames, or finance data.
    def do_GET(self):
        self.respond(False)
    def do_HEAD(self):
        self.respond(True)
    def respond(self, head):
        if self.headers.get("Host") != self.server.expected_host:
            self.send_error(400)
            return
        origin = self.headers.get("Origin")
        if origin not in (None, self.server.expected_origin):
            self.send_error(403)
            return
        # Exact allow-list: no arbitrary paths, traversal, upload, state or CORS.
        entry = self.server.assets.get(self.path)
        if entry is None:
            self.send_error(404)
            return
        content_type, content = entry
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(content)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Security-Policy", CSP)
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        self.end_headers()
        if not head:
            self.wfile.write(content)
    def do_POST(self):
        self.send_error(405)
    do_PUT = do_PATCH = do_DELETE = do_OPTIONS = do_POST

def main():
    if sys.version_info < (3, 8):
        sys.exit("Python 3.8 or later is required; no software was installed.")
    parser = argparse.ArgumentParser(description="TradeRisk RC61 local trial (loopback only)")
    parser.add_argument("--port", type=int, default=48761)
    parser.add_argument("--no-browser", action="store_true")
    args = parser.parse_args()
    if args.port < 1024 or args.port > 65535:
        parser.error("port must be 1024..65535")
    try:
        assets = load_assets()
        server = LoopbackServer(("127.0.0.1", args.port), Handler)
    except (ValueError, KeyError, OSError, json.JSONDecodeError) as exc:
        sys.exit("Local trial did not start. Verify the ZIP or port. " + str(exc))
    with server:
        server.assets = assets
        server.expected_host = f"127.0.0.1:{args.port}"
        server.expected_origin = "http://" + server.expected_host
        url = server.expected_origin + "/"
        print("LOCAL TRIAL ONLY: " + url, flush=True)
        print("Separate browser storage from the published app. Use fictional data only.", flush=True)
        print("Press Ctrl+C to stop. Keep this terminal open while testing.", flush=True)
        if not args.no_browser:
            threading.Thread(target=lambda: webbrowser.open(url), daemon=True).start()
        try:
            server.serve_forever(poll_interval=0.2)
        except KeyboardInterrupt:
            print("\nLocal trial stopped.")
if __name__ == "__main__":
    main()
