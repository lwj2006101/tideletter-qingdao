#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
潮汐来信 · 中国石油大学（华东）—— 零依赖静态站点服务器

特性：
  - 站点根目录固定为脚本同级的 dist 目录（可用环境变量 TIDELETTER_DIST 覆盖）
  - 绑定 0.0.0.0，支持局域网访问
  - 端口优先 8080，被占用则 5173，再依次探测空闲端口；自动避开 18426
  - 正确的 MIME：.html -> text/html; charset=utf-8，.pdf -> application/pdf
  - 响应头 Cache-Control: no-cache（含 Pragma / Expires 兜底）
  - 纯 Python 标准库，零 npm / 零 pip 依赖

用法：
  python serve.py
"""

import os
import sys
import socket
import http.server
import socketserver
from pathlib import Path

# ---------------------------------------------------------------- 站点根目录
BASE_DIR = Path(__file__).resolve().parent
DIST_DIR = BASE_DIR / "dist"
_env_dist = os.environ.get("TIDELETTER_DIST")
if _env_dist:
    DIST_DIR = Path(_env_dist).resolve()

# ---------------------------------------------------------------- 端口策略
PREFERRED_PORTS = [8080, 5173]
AVOID_PORTS = {18426}
FALLBACK_PORTS = (
    list(range(8081, 8101))
    + list(range(5174, 5184))
    + list(range(3000, 3011))
)

# ---------------------------------------------------------------- MIME 映射
MIME_TYPES = {
    ".html": "text/html; charset=utf-8",
    ".htm": "text/html; charset=utf-8",
    ".pdf": "application/pdf",
    ".js": "application/javascript; charset=utf-8",
    ".mjs": "application/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".xml": "application/xml; charset=utf-8",
    ".txt": "text/plain; charset=utf-8",
    ".md": "text/markdown; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".gif": "image/gif",
    ".webp": "image/webp",
    ".bmp": "image/bmp",
    ".ico": "image/x-icon",
    ".mp3": "audio/mpeg",
    ".wav": "audio/wav",
    ".ogg": "audio/ogg",
    ".m4a": "audio/mp4",
    ".mp4": "video/mp4",
    ".woff": "font/woff",
    ".woff2": "font/woff2",
    ".ttf": "font/ttf",
}


class TideHandler(http.server.SimpleHTTPRequestHandler):
    """在标准静态处理器之上，注入自定义 MIME 与 no-cache 响应头。"""

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(DIST_DIR), **kwargs)

    def guess_type(self, path):
        ext = Path(path).suffix.lower()
        if ext in MIME_TYPES:
            return MIME_TYPES[ext]
        return super().guess_type(path)

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache, no-store, must-revalidate")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        super().end_headers()


class ReusableTCPServer(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


def _port_is_free(port: int) -> bool:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        try:
            s.bind(("0.0.0.0", port))
            return True
        except OSError:
            return False


def pick_port() -> int:
    for p in PREFERRED_PORTS:
        if p not in AVOID_PORTS and _port_is_free(p):
            return p
    for p in FALLBACK_PORTS:
        if p not in AVOID_PORTS and _port_is_free(p):
            return p
    return 0  # 交给系统随机分配空闲端口


def _lan_ip() -> str:
    """尽力获取本机局域网 IPv4；失败时回退到占位符。"""
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("223.5.5.5", 80))  # 仅用于选路，不发包
            return s.getsockname()[0]
    except Exception:
        return "<本机局域网IP>"


def main() -> None:
    if not (DIST_DIR / "index.html").is_file():
        print(f"[错误] 未找到站点首页: {DIST_DIR / 'index.html'}")
        sys.exit(1)

    port = pick_port()
    with ReusableTCPServer(("0.0.0.0", port), TideHandler) as httpd:
        actual_port = httpd.server_address[1]
        line = "=" * 64
        print(line)
        print("潮汐来信 · 中国石油大学（华东）  静态站点已启航")
        print(line)
        print(f"站点根目录 : {DIST_DIR}")
        print(f"监听地址   : 0.0.0.0:{actual_port}")
        print(f"本机访问   : http://localhost:{actual_port}/")
        print(f"局域网访问 : http://{_lan_ip()}:{actual_port}/")
        print(f"响应头     : Cache-Control: no-cache")
        print(f"停止服务   : 按 Ctrl+C")
        print(line)
        sys.stdout.flush()
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\n服务已停止。")
        finally:
            httpd.server_close()


if __name__ == "__main__":
    main()
