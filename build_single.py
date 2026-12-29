# -*- coding: utf-8 -*-
"""打包生成可直接发到微信聊天/文件传输助手打开的单文件 HTML 版本"""
from pathlib import Path
import re

root = Path(__file__).resolve().parent
html = (root / "index.html").read_text(encoding="utf-8")
css = (root / "css" / "style.css").read_text(encoding="utf-8")

scripts = []
for rel in ["js/data.js", "js/engine.js", "js/ai.js", "js/canvas.js", "js/ui.js"]:
    code = (root / rel).read_text(encoding="utf-8")
    scripts.append(f"/* === {rel} === */\n{code}")
merged_js = "\n\n".join(scripts)

html = html.replace('<link rel="stylesheet" href="css/style.css" />', f"<style>\n{css}\n</style>")
html = re.sub(
    r'\s*<script src="js/data\.js"></script>[\s\S]*?<script src="js/ui\.js"></script>',
    lambda _: f"\n  <script>\n{merged_js}\n  </script>",
    html,
    count=1,
)

out_path = root / "无尽之海·深渊纪元_微信单文件版.html"
out_path.write_text(html, encoding="utf-8")
print(f"Bundled: {out_path} ({out_path.stat().st_size // 1024} KB)")
