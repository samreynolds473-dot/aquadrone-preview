#!/usr/bin/env python3
"""Swap preview canonicals, hreflang, Open Graph, schema and sitemap URLs
to the production origin, and drop the preview noindex.

Dry-run by default. Pass --apply to write files.
This script only edits the preview folder in this repo. It never contacts
aquadrone.co.il.

Go-live is: deploy versions/banner-clean-swap-title-v2/ as the site root,
then run this script with --apply, then publish seo/redirect-map.csv as
host 301s (see seo/go-live-checklist.md).
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CONFIG = json.loads((ROOT / "seo" / "site.config.json").read_text(encoding="utf-8"))
PREVIEW = CONFIG["previewOrigin"].rstrip("/")
PRODUCTION = CONFIG["productionOrigin"].rstrip("/")
SITE = ROOT / CONFIG["siteRoot"]

TEXT_SUFFIXES = {".html", ".xml", ".txt", ".css", ".js", ".json"}


def files():
    for path in SITE.rglob("*"):
        if not path.is_file():
            continue
        if path.suffix.lower() not in TEXT_SUFFIXES:
            continue
        if path.name.startswith("."):
            continue
        yield path


def transform(text: str, path: Path) -> str:
    text = text.replace(PREVIEW, PRODUCTION)
    # Preview pages are noindex. Thank-you stays noindex after the swap.
    if "thank-you" in path.as_posix():
        text = text.replace(
            'content="noindex,nofollow"',
            'content="noindex,nofollow"',
        )
    else:
        text = text.replace(
            'content="noindex,nofollow"',
            'content="index,follow"',
        )
        text = text.replace(
            'content="noindex, follow"',
            'content="index,follow"',
        )
    if path.name == "robots.txt":
        lines = [ln for ln in text.splitlines() if ln.strip()]
        body = "\n".join(lines)
        if "Disallow: /versions/" not in body:
            body += "\nDisallow: /versions/"
        if "Disallow: /thank-you/" not in body:
            body += "\nDisallow: /thank-you/"
        if "Disallow: /en/thank-you/" not in body:
            body += "\nDisallow: /en/thank-you/"
        text = body + "\n"
    return text


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--apply", action="store_true", help="Write changes. Default is a dry run.")
    args = parser.parse_args()
    if not SITE.is_dir():
        print(f"Missing site root: {SITE}", file=sys.stderr)
        return 1
    changed = 0
    for path in files():
        original = path.read_text(encoding="utf-8")
        updated = transform(original, path)
        if updated == original:
            continue
        changed += 1
        rel = path.relative_to(ROOT)
        if args.apply:
            path.write_text(updated, encoding="utf-8")
            print(f"updated {rel}")
        else:
            print(f"would update {rel}")
    mode = "applied" if args.apply else "dry-run"
    print(f"{mode}: {changed} files, {PREVIEW} -> {PRODUCTION}")
    if not args.apply:
        print("Re-run with --apply to write. Then bump cache-bust query strings if CSS or JS changed.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
