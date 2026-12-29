#!/usr/bin/env python3
"""
Local save server for Hello Kitty Birthday Scrapbook.

Serves the static website AND persists all changes directly into the project folder:
  - data/scrapbook.json   (all settings, captions, albums, notes, tracks metadata)
  - media/<id>.<ext>      (all uploaded photos, videos, thumbnails, and audio files)

Once you're happy with your scrapbook, simply deploy the entire folder
(GitHub Pages, Netlify, Vercel, etc.). Visitors will automatically see
everything saved in data/scrapbook.json and media/.
"""

import json
import mimetypes
import os
import re
import shutil
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlparse

ROOT = Path(__file__).resolve().parent
DATA_DIR = ROOT / "data"
MEDIA_DIR = ROOT / "media"
STATE_FILE = DATA_DIR / "scrapbook.json"

LOCK = threading.Lock()

EXT_BY_CONTENT_TYPE = {
    "image/jpeg": ".jpg",
    "image/jpg": ".jpg",
    "image/png": ".png",
    "image/gif": ".gif",
    "image/webp": ".webp",
    "image/avif": ".avif",
    "image/svg+xml": ".svg",
    "video/mp4": ".mp4",
    "video/webm": ".webm",
    "video/quicktime": ".mov",
    "video/ogg": ".ogv",
    "audio/mpeg": ".mp3",
    "audio/mp3": ".mp3",
    "audio/wav": ".wav",
    "audio/x-wav": ".wav",
    "audio/ogg": ".ogg",
    "audio/mp4": ".m4a",
    "audio/webm": ".weba",
    "audio/flac": ".flac",
}

SAFE_ID_RE = re.compile(r"^[a-zA-Z0-9._-]+$")


def ensure_dirs():
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    MEDIA_DIR.mkdir(parents=True, exist_ok=True)
    if not STATE_FILE.exists():
        write_data({"state": {}, "mediaMap": {}})


def read_data():
    if not STATE_FILE.exists():
        return {"state": {}, "mediaMap": {}}
    try:
        with STATE_FILE.open("r", encoding="utf-8") as f:
            data = json.load(f)
            if not isinstance(data, dict):
                return {"state": {}, "mediaMap": {}}
            data.setdefault("state", {})
            data.setdefault("mediaMap", {})
            return data
    except Exception:
        return {"state": {}, "mediaMap": {}}


def write_data(data):
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    tmp_path = STATE_FILE.with_suffix(".json.tmp")
    with tmp_path.open("w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    os.replace(tmp_path, STATE_FILE)


def guess_extension(content_type):
    if not content_type:
        return ".bin"
    base = content_type.split(";")[0].strip().lower()
    if base in EXT_BY_CONTENT_TYPE:
        return EXT_BY_CONTENT_TYPE[base]
    ext = mimetypes.guess_extension(base)
    return ext or ".bin"


class ScrapbookHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def end_headers(self):
        # Avoid stale cache for scrapbook.json while editing locally
        if self.path.startswith("/data/scrapbook.json") or self.path.startswith("/api/"):
            self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def _send_json(self, payload, status=200):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _read_body(self):
        length = int(self.headers.get("Content-Length", "0"))
        return self.rfile.read(length) if length > 0 else b""

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == "/api/ping":
            self._send_json({"ok": True, "mode": "local-file-server"})
            return
        super().do_GET()

    def do_POST(self):
        parsed = urlparse(self.path)

        if parsed.path == "/api/state":
            try:
                raw = self._read_body()
                payload = json.loads(raw.decode("utf-8"))
                key = payload.get("key")
                value = payload.get("value")
                if not isinstance(key, str) or not key:
                    self._send_json({"ok": False, "error": "Invalid key"}, 400)
                    return
                with LOCK:
                    data = read_data()
                    data["state"][key] = value
                    write_data(data)
                self._send_json({"ok": True})
            except Exception as exc:
                self._send_json({"ok": False, "error": str(exc)}, 500)
            return

        if parsed.path == "/api/clear":
            try:
                with LOCK:
                    if MEDIA_DIR.exists():
                        shutil.rmtree(MEDIA_DIR)
                    MEDIA_DIR.mkdir(parents=True, exist_ok=True)
                    write_data({"state": {}, "mediaMap": {}})
                self._send_json({"ok": True})
            except Exception as exc:
                self._send_json({"ok": False, "error": str(exc)}, 500)
            return

        self._send_json({"ok": False, "error": "Not found"}, 404)

    def do_PUT(self):
        parsed = urlparse(self.path)
        if not parsed.path.startswith("/api/media/"):
            self._send_json({"ok": False, "error": "Not found"}, 404)
            return

        media_id = unquote(parsed.path[len("/api/media/"):]).strip()
        if not media_id or not SAFE_ID_RE.match(media_id):
            self._send_json({"ok": False, "error": "Invalid media id"}, 400)
            return

        try:
            body = self._read_body()
            ext = guess_extension(self.headers.get("Content-Type", ""))
            filename = f"{media_id}{ext}"
            rel_path = f"media/{filename}"
            dest = MEDIA_DIR / filename

            with LOCK:
                MEDIA_DIR.mkdir(parents=True, exist_ok=True)
                data = read_data()
                # Remove old file if extension changed
                old_rel = data["mediaMap"].get(media_id)
                if old_rel and old_rel != rel_path:
                    old_path = ROOT / old_rel
                    if old_path.exists() and old_path.is_file():
                        old_path.unlink()
                dest.write_bytes(body)
                data["mediaMap"][media_id] = rel_path
                write_data(data)

            self._send_json({"ok": True, "id": media_id, "path": rel_path})
        except Exception as exc:
            self._send_json({"ok": False, "error": str(exc)}, 500)

    def do_DELETE(self):
        parsed = urlparse(self.path)
        if not parsed.path.startswith("/api/media/"):
            self._send_json({"ok": False, "error": "Not found"}, 404)
            return

        media_id = unquote(parsed.path[len("/api/media/"):]).strip()
        if not media_id or not SAFE_ID_RE.match(media_id):
            self._send_json({"ok": False, "error": "Invalid media id"}, 400)
            return

        try:
            with LOCK:
                data = read_data()
                old_rel = data["mediaMap"].pop(media_id, None)
                if old_rel:
                    old_path = ROOT / old_rel
                    if old_path.exists() and old_path.is_file():
                        old_path.unlink()
                write_data(data)
            self._send_json({"ok": True})
        except Exception as exc:
            self._send_json({"ok": False, "error": str(exc)}, 500)


def main():
    ensure_dirs()
    port = int(os.environ.get("PORT", "8000"))
    server = ThreadingHTTPServer(("127.0.0.1", port), ScrapbookHandler)
    print(f"🎀 Hello Kitty Birthday Scrapbook server running at http://localhost:{port}")
    print(f"💾 Changes auto-save to: {STATE_FILE} and {MEDIA_DIR}/")
    print("Press Ctrl+C to stop.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping server...")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
