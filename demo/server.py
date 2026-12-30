"""Serve ShieldMart and its embedded CartShield panel on loopback."""
import http.client
import json
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

DEMO = Path(__file__).resolve().parent
EXTENSION = DEMO.parent / "extension"
ORIGIN = "http://127.0.0.1:4173"


def panel_script():
    manifest = json.loads((EXTENSION / "manifest.json").read_text())
    scripts = manifest["content_scripts"][0]["js"]
    # Keep the preview's browser adapter private to the bundled scripts.
    adapter = (DEMO / "adapter.js").read_text()
    sources = [EXTENSION / "utils/storage.js"]
    sources.extend(EXTENSION / script for script in scripts)
    bundle = "\n".join(path.read_text(encoding="utf-8") for path in sources)
    return "(() => {\n" + adapter + "\nconst chrome = runPreview();\nif (!chrome) return;\n" + bundle + "\n})();"


class ShieldMart(BaseHTTPRequestHandler):
    def respond(self, content, kind, status=200):
        self.send_response(status)
        self.send_header("Content-Type", kind)
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(content)

    def do_GET(self):
        path = self.path.split("?", 1)[0]
        if path == "/cartshield.css":
            self.respond((EXTENSION / "components/styles.css").read_bytes(), "text/css")
        elif path == "/cartshield.js":
            self.respond(panel_script().encode(), "text/javascript")
        else:
            page = (DEMO / "index.html").read_bytes()
            self.respond(page, "text/html; charset=utf-8")

    def do_POST(self):
        if self.path != "/chat" or self.headers.get("Origin") != ORIGIN:
            return self.send_error(403)
        length = int(self.headers.get("Content-Length", "0"))
        if not 0 < length <= 65536:
            return self.send_error(400)
        connection = http.client.HTTPConnection("127.0.0.1", 8766, timeout=18)
        try:
            connection.request("POST", "/chat", self.rfile.read(length),
                               {"Content-Type": "application/json"})
            response = connection.getresponse()
            self.respond(response.read(), "application/json", response.status)
        except (OSError, http.client.HTTPException):
            self.send_error(503, "CartShield backend unavailable")
        finally:
            connection.close()


if __name__ == "__main__":
    with ThreadingHTTPServer(("127.0.0.1", 4173), ShieldMart) as server:
        print(f"ShieldMart running at {ORIGIN}/", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
