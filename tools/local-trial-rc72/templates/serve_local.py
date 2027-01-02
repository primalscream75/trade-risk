#!/usr/bin/env python3
"""Static, offline-only loopback trial for TradeRisk RC72. No storage or API."""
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
PORT = 48772
COMMIT = "bd2b76ffea14b057b7b8a0e0021dd3f45e198759"
FIXTURE = "fixtures/fabricated-plan-history.json"
FIXTURE_SPEC = {"sha256":"f56afd8b4728e600ca93f18583935e381ed7aabc7996a13bbd168d077e9a5212",
                "gitBlobSha":"be348fd82e9cba1c1b527838e6d24c8f20ff2a12","bytes":1518}
CSP = ("default-src 'none'; script-src 'self' 'unsafe-inline'; "
       "style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; "
       "connect-src 'self'; worker-src 'self' blob:; manifest-src 'self'; "
       "font-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
MIME = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
        ".json": "application/json; charset=utf-8", ".png": "image/png"}

def load_assets():
    manifest = json.loads((ROOT / "ASSET-MANIFEST.json").read_text(encoding="utf-8"))
    if manifest.get("schema") != "trade-risk-local-trial-assets-v2" or manifest.get("sourceCommit") != COMMIT:
        raise ValueError("invalid asset manifest")
    declared = manifest.get("assets")
    app = ROOT / "app"
    if not isinstance(declared, dict) or len(declared) != 77 or not app.is_dir() or app.is_symlink():
        raise ValueError("missing app folder or invalid manifest")
    if set(p.name for p in app.iterdir()) != set(declared):
        raise ValueError("unexpected/missing asset; re-extract the original ZIP")
    # The one tutorial history is a local-only file selection. Never serve
    # it over HTTP or allow arbitrary files inside the fixture folder.
    fixture_dir = ROOT / "fixtures"
    fixture_path = ROOT / FIXTURE
    if manifest.get("fixtures") != {FIXTURE:FIXTURE_SPEC} or not fixture_dir.is_dir() or fixture_dir.is_symlink() or set(p.name for p in fixture_dir.iterdir()) != {fixture_path.name} or fixture_path.is_symlink() or not fixture_path.is_file():
        raise ValueError("invalid fictional fixture folder")
    fixture_data = fixture_path.read_bytes()
    fixture_blob = hashlib.sha1(b"blob " + str(len(fixture_data)).encode() + b"\0" + fixture_data).hexdigest()
    if len(fixture_data)!=FIXTURE_SPEC["bytes"] or hashlib.sha256(fixture_data).hexdigest()!=FIXTURE_SPEC["sha256"] or fixture_blob!=FIXTURE_SPEC["gitBlobSha"]:
        raise ValueError("fictional fixture hash mismatch; re-extract original ZIP")
    assets = {}
    for name, spec in declared.items():
        if not re.fullmatch(r"[A-Za-z0-9_.-]+", name) or name.startswith("."):
            raise ValueError("invalid asset path")
        file = app / name
        if file.is_symlink() or not file.is_file() or file.suffix not in MIME:
            raise ValueError("invalid asset file")
        data = file.read_bytes()
        blob = hashlib.sha1(b"blob " + str(len(data)).encode() + b"\0" + data).hexdigest()
        if len(data) != spec["bytes"] or hashlib.sha256(data).hexdigest() != spec["sha256"] or blob != spec["gitBlobSha"]:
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
    parser = argparse.ArgumentParser(description="TradeRisk RC72 local trial (loopback only)")
    parser.add_argument("--no-browser", action="store_true")
    args = parser.parse_args()
    try:
        assets = load_assets()
        server = LoopbackServer(("127.0.0.1", PORT), Handler)
    except (ValueError, KeyError, OSError, json.JSONDecodeError) as exc:
        sys.exit("Local trial did not start. Verify the ZIP or port. " + str(exc))
    with server:
        server.assets = assets
        server.expected_host = f"127.0.0.1:{PORT}"
        server.expected_origin = "http://" + server.expected_host
        url = server.expected_origin + "/"
        print("LOCAL TRIAL ONLY: " + url, flush=True)
        print("Separate storage from the published app, RC61/65/67/69: fixed port 48772. Fictional data only.", flush=True)
        print("Press Ctrl+C to stop. Keep this terminal open while testing.", flush=True)
        if not args.no_browser:
            threading.Thread(target=lambda: webbrowser.open(url), daemon=True).start()
        try:
            server.serve_forever(poll_interval=0.2)
        except KeyboardInterrupt:
            print("\nLocal trial stopped.")
if __name__ == "__main__":
    main()
