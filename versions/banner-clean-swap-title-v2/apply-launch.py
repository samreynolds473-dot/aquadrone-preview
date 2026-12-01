#!/usr/bin/env python3
"""Flip preview URLs to the live origin. Does nothing while launch is false."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
cfg = json.loads((ROOT / "launch.config.json").read_text(encoding="utf-8"))
if not cfg.get("launch"):
    raise SystemExit("launch is false. github.io and noindex stay.")

preview = cfg["previewOrigin"].rstrip("/")
live = cfg["liveOrigin"].rstrip("/")
changed = 0
for path in list(ROOT.rglob("*.html")) + [ROOT / "sitemap.xml", ROOT / "sitemap-he.xml", ROOT / "sitemap-en.xml", ROOT / "robots.txt"]:
    if not path.exists():
        continue
    text = path.read_text(encoding="utf-8")
    updated = text.replace(preview, live).replace(
        '<meta name="robots" content="noindex,nofollow">',
        '<meta name="robots" content="index,follow">',
    )
    if updated != text:
        path.write_text(updated, encoding="utf-8")
        changed += 1
print(f"launch applied to {changed} files")
