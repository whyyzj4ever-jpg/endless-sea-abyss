# -*- coding: utf-8 -*-
"""启动局域网静态 Web 服务，供电脑浏览器或同一 Wi-Fi 下的手机微信直接访问"""
import http.server
import os
import socket
import socketserver
from pathlib import Path

PORT = int(os.environ.get("PORT", "8765"))
ROOT = Path(__file__).resolve().parent
os.chdir(ROOT)


def get_lan_ips():
    ips = set()
    try:
        hostname = socket.gethostname()
        for info in socket.getaddrinfo(hostname, None, socket.AF_INET):
            ip = info[4][0]
            if not ip.startswith("127."):
                ips.add(ip)
    except Exception:
        pass
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ips.add(s.getsockname()[0])
        s.close()
    except Exception:
        pass
    return sorted(ips)


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".html": "text/html; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".js": "application/javascript; charset=utf-8",
        ".json": "application/json; charset=utf-8",
    }

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()


class ReusableTCPServer(socketserver.TCPServer):
    allow_reuse_address = True


if __name__ == "__main__":
    with ReusableTCPServer(("0.0.0.0", PORT), QuietHandler) as httpd:
        print("=" * 56)
        print("【无尽之海·深渊纪元】H5 服务器已启动")
        print(f"电脑直接访问:  http://localhost:{PORT}")
        for ip in get_lan_ips():
            print(f"手机微信访问:  http://{ip}:{PORT}  (复制发到微信点开即玩)")
        print("=" * 56, flush=True)
        httpd.serve_forever()
