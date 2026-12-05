"""Send a bodyless Healthchecks.io ping without giving the ping URL to Grafana."""

import os
import re
import sys
from http.client import HTTPException, HTTPSConnection
from http.server import BaseHTTPRequestHandler, HTTPServer

HOST = "hc-ping.com"
PING_URL = re.compile(
    rf"https://{re.escape(HOST)}(/[0-9a-fA-F]{{8}}(?:-[0-9a-fA-F]{{4}}){{3}}-[0-9a-fA-F]{{12}})"
)


def ping_path(url):
    match = PING_URL.fullmatch(url)
    if match is None:
        raise ValueError("HEALTHCHECKS_PING_URL must be the https://hc-ping.com/<uuid> ping URL")
    return match.group(1)


def ping(path):
    connection = HTTPSConnection(HOST, timeout=5)
    try:
        connection.request("GET", path)
        return 200 <= connection.getresponse().status < 300
    except (OSError, HTTPException):
        return False
    finally:
        connection.close()


class PingHandler(BaseHTTPRequestHandler):
    def do_POST(self):
        if self.path != "/ping":
            self.send_response(404)
        elif ping(self.server.ping_path):
            self.send_response(204)
        else:
            self.send_response(502)
        self.end_headers()

    def log_message(self, format, *args):
        # Never log paths or upstream errors. They can contain the ping credential.
        return


def main():
    try:
        path = ping_path(os.environ.get("HEALTHCHECKS_PING_URL", ""))
    except ValueError as error:
        sys.exit(str(error))
    if sys.argv[1:] == ["--check-url"]:
        return
    with HTTPServer(("", 8080), PingHandler) as server:
        server.ping_path = path
        server.serve_forever()


if __name__ == "__main__":
    main()
