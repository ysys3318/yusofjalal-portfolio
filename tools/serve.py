#!/usr/bin/env python3
"""Local preview for the portfolio. Serves site/ only, on this Mac only.

    python3 tools/serve.py            http://localhost:4173
    python3 tools/serve.py --port N   another port
    python3 tools/serve.py --lan      also reachable from a phone on the same Wi-Fi
"""
import argparse
import functools
import http.server
import pathlib

SITE = pathlib.Path(__file__).resolve().parent.parent / "site"


class Server(http.server.ThreadingHTTPServer):
    # The default queue of 5 resets connections when a page asks for all its files at once.
    request_queue_size = 128


class Handler(http.server.SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript",
        ".glsl": "text/plain",
    }

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def send_error(self, code, message=None, explain=None):
        page = SITE / "404.html"
        if code == 404 and page.exists():
            body = page.read_bytes()
            self.send_response(404)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            if self.command != "HEAD":
                self.wfile.write(body)
            return
        super().send_error(code, message, explain)

    def log_message(self, fmt, *args):
        if len(args) > 1 and str(args[1])[:1] in "45":
            super().log_message(fmt, *args)


if __name__ == "__main__":
    cli = argparse.ArgumentParser()
    cli.add_argument("--port", type=int, default=4173)
    cli.add_argument("--lan", action="store_true")
    args = cli.parse_args()
    host = "0.0.0.0" if args.lan else "127.0.0.1"
    handler = functools.partial(Handler, directory=str(SITE))
    print(f"Two Homes preview: http://localhost:{args.port}", flush=True)
    try:
        Server((host, args.port), handler).serve_forever()
    except KeyboardInterrupt:
        pass
