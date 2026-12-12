#!/usr/bin/env python3
"""
Build fully standalone, single-file HTML bundles for explayn lessons into dist/.

Each output file (dist/<subject>/<lesson>/index.html) embeds all local image
assets as deduplicated base64 data URIs, strips hub-only links/manifests, and
runs directly via double-click (file://) with zero external local dependencies.

Usage:
  python3 scripts/bundle.py                     # Bundle all lessons
  python3 scripts/bundle.py crafts/kekshaus     # Bundle a single lesson
"""

from __future__ import annotations

import base64
import json
import mimetypes
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"

ASSET_EXTS = {".webp", ".png", ".jpg", ".jpeg", ".gif", ".svg"}
MIME_MAP = {
    ".webp": "image/webp",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".gif": "image/gif",
    ".svg": "image/svg+xml",
}


def to_data_uri(file_path: Path) -> str:
    ext = file_path.suffix.lower()
    mime = MIME_MAP.get(ext) or mimetypes.guess_type(file_path.name)[0] or "application/octet-stream"
    encoded = base64.b64encode(file_path.read_bytes()).decode("ascii")
    return f"data:{mime};base64,{encoded}"


def find_lessons(args: list[str]) -> list[Path]:
    if args:
        lessons = []
        for raw in args:
            p = (ROOT / raw).resolve()
            if p.is_file() and p.name == "index.html":
                p = p.parent
            if not (p / "index.html").is_file():
                sys.exit(f"Error: no index.html found in {raw}")
            lessons.append(p)
        return lessons

    # Auto-discover all <subject>/<lesson>/index.html folders
    skip_top = {"dist", "docs", "scripts", "templates", ".git"}
    lessons: list[Path] = []
    for subject_dir in sorted(ROOT.iterdir()):
        if not subject_dir.is_dir() or subject_dir.name in skip_top or subject_dir.name.startswith("."):
            continue
        for lesson_dir in sorted(subject_dir.iterdir()):
            if lesson_dir.is_dir() and (lesson_dir / "index.html").is_file():
                lessons.append(lesson_dir)
    return lessons


def bundle_lesson(lesson_dir: Path) -> Path:
    rel_dir = lesson_dir.relative_to(ROOT)
    html = (lesson_dir / "index.html").read_text(encoding="utf-8")

    # 1. Remove external manifest link (causes console errors on file://)
    html = re.sub(r'[ \t]*<link[^>]+rel=["\']manifest["\'][^>]*>\r?\n?', "", html, flags=re.I)

    # 2. Inline <link rel="icon|apple-touch-icon" href="..."> directly (small icons)
    def inline_link_icon(match: re.Match[str]) -> str:
        tag = match.group(0)
        href_m = re.search(r'href=(["\'])([^"\']+)\1', tag)
        if not href_m:
            return tag
        href = href_m.group(2)
        if href.startswith(("http://", "https://", "data:", "//")):
            return tag
        asset = (lesson_dir / href).resolve()
        if asset.is_file() and asset.suffix.lower() in ASSET_EXTS:
            return tag.replace(href_m.group(0), f'href="{to_data_uri(asset)}"')
        return tag

    html = re.sub(r'<link[^>]+rel=["\'](?:icon|apple-touch-icon)["\'][^>]*>', inline_link_icon, html, flags=re.I)

    # 3. Collect all deduplicated local image assets referenced in HTML or JS
    assets: dict[str, str] = {}

    def register_asset(rel_path: str) -> str | None:
        if rel_path.startswith(("http://", "https://", "data:", "//", "#", "../")):
            return None
        candidate = (lesson_dir / rel_path).resolve()
        try:
            candidate.relative_to(lesson_dir.resolve())
        except ValueError:
            return None
        if candidate.is_file() and candidate.suffix.lower() in ASSET_EXTS:
            if rel_path not in assets:
                assets[rel_path] = to_data_uri(candidate)
            return rel_path
        return None

    # Rewrite static <image href="..."> and <img src="..."> to hydrate from deduplicated map
    def rewrite_media_attr(match: re.Match[str]) -> str:
        prefix, attr, quote, val = match.group(1), match.group(2), match.group(3), match.group(4)
        key = register_asset(val)
        if not key:
            return match.group(0)
        return f'{prefix}data-inline-attr="{attr}" data-inline-src="{key}" {attr}=""'

    html = re.sub(
        r'(<(?:image|img)\b[^>]*?\s)(href|xlink:href|src)=(["\'])([^"\']+)\3',
        rewrite_media_attr,
        html,
        flags=re.I,
    )

    # Rewrite local image string literals inside <script> blocks to reference the map
    def rewrite_script(match: re.Match[str]) -> str:
        open_tag, body, close_tag = match.group(1), match.group(2), match.group(3)
        if re.search(r'\bsrc\s*=', open_tag, flags=re.I):
            return match.group(0)

        def replace_literal(str_m: re.Match[str]) -> str:
            val = str_m.group(2)
            key = register_asset(val)
            if not key:
                return str_m.group(0)
            return f'window.__EXPLAYN_ASSETS__[{json.dumps(key)}]'

        new_body = re.sub(r'(["\'])([^"\'\n]+\.(?:webp|png|jpe?g|gif|svg))\1', replace_literal, body, flags=re.I)
        return open_tag + new_body + close_tag

    html = re.sub(r'(<script\b[^>]*>)([\s\S]*?)(</script>)', rewrite_script, html, flags=re.I)

    # 4. Remove hub-only back-links (href="../../") from standalone HTML
    html = re.sub(
        r'[ \t]*<a\b[^>]*\bhref=(["\'])\.\./\.\./\1[^>]*>[\s\S]*?</a>\r?\n?',
        "",
        html,
        flags=re.I,
    )

    # 5. Inject deduplicated asset map + synchronous hydrator before the first inline <script>
    if assets:
        loader = (
            "<script>\n"
            f"window.__EXPLAYN_ASSETS__ = {json.dumps(assets, separators=(',', ':'))};\n"
            'document.querySelectorAll("[data-inline-src]").forEach(el => {\n'
            '  const src = window.__EXPLAYN_ASSETS__[el.getAttribute("data-inline-src")];\n'
            '  if (src) el.setAttribute(el.getAttribute("data-inline-attr") || "src", src);\n'
            "});\n"
            "</script>\n"
        )
        # Insert right before the first <script> in <body> (or before </body>)
        body_pos = html.lower().find("<body")
        script_pos = html.lower().find("<script", body_pos if body_pos != -1 else 0)
        if script_pos != -1:
            html = html[:script_pos] + loader + html[script_pos:]
        elif "</body>" in html:
            html = html.replace("</body>", loader + "</body>", 1)

    out_path = DIST / rel_dir / "index.html"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(html, encoding="utf-8")
    return out_path


def main() -> None:
    lessons = find_lessons(sys.argv[1:])
    if not lessons:
        sys.exit("No lessons found.")
    for lesson_dir in lessons:
        out = bundle_lesson(lesson_dir)
        size_kb = out.stat().st_size / 1024
        print(f"Built {out.relative_to(ROOT)} ({size_kb:.1f} KB)")


if __name__ == "__main__":
    main()
