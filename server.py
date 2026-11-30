"""Serve the key-free Rehab Together prototype."""

import os
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

PUBLIC = Path(__file__).resolve().parent / "public"
ASSETS = {
    "/": ("index.html", "text/html"),
    "/app.mjs": ("app.mjs", "text/javascript"),
    "/model.mjs": ("model.mjs", "text/javascript"),
    "/voice.mjs": ("voice.mjs", "text/javascript"),
    "/styles.css": ("styles.css", "text/css"),
}


class AppHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        self.serve_asset()

    def do_HEAD(self):
        self.serve_asset()

    def serve_asset(self):
        asset = ASSETS.get(urlsplit(self.path).path)
        if asset is None:
            self.send_error(HTTPStatus.NOT_FOUND)
            return

        filename, media_type = asset
        try:
            body = (PUBLIC / filename).read_bytes()
        except OSError:
            self.log_error("Unable to load asset %s", filename)
            self.send_error(HTTPStatus.INTERNAL_SERVER_ERROR)
            return

        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", f"{media_type}; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        if self.command == "GET":
            self.wfile.write(body)


def main():
    port = int(os.environ.get("PORT", "8080"))
    with ThreadingHTTPServer(("0.0.0.0", port), AppHandler) as server:
        print(f"Rehab Together is listening on port {server.server_port}", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
