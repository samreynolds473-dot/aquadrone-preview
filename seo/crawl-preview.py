#!/usr/bin/env python3
"""Crawl the preview and check the SEO rules for AWB-63.

Usage:
  python3 seo/crawl-preview.py https://samreynolds473-dot.github.io/aquadrone-preview/versions/banner-clean-swap-title-v2/
"""
from __future__ import annotations

import json
import re
import sys
import urllib.parse
import urllib.request
from collections import defaultdict
from html.parser import HTMLParser

BASE = sys.argv[1].rstrip("/") + "/"
HOST = urllib.parse.urlsplit(BASE).netloc
SKIP_EXT = (".jpg", ".jpeg", ".png", ".webp", ".avif", ".svg", ".mp4", ".woff2", ".css", ".js", ".pdf", ".gif")


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.title = []
        self.in_title = False
        self.h1 = []
        self.in_h1 = False
        self.desc = ""
        self.robots = ""
        self.canonical = ""
        self.hreflang = []
        self.alts = []
        self.links = []
        self.jsonld = []
        self.in_json = False
        self.json_buf = []
        self.lang = ""
        self.dir = ""

    def handle_starttag(self, tag, attrs):
        a = {k: (v or "") for k, v in attrs}
        if tag == "html":
            self.lang = a.get("lang", "")
            self.dir = a.get("dir", "")
        if tag == "title":
            self.in_title = True
        if tag == "h1":
            self.in_h1 = True
            self.h1.append("")
        if tag == "meta" and a.get("name", "").lower() == "description":
            self.desc = a.get("content", "")
        if tag == "meta" and a.get("name", "").lower() == "robots":
            self.robots = a.get("content", "")
        if tag == "link" and a.get("rel", "").lower() == "canonical":
            self.canonical = a.get("href", "")
        if tag == "link" and "alternate" in a.get("rel", "").lower() and a.get("hreflang"):
            self.hreflang.append((a.get("hreflang"), a.get("href", "")))
        if tag == "img":
            self.alts.append(a.get("alt"))
        if tag == "a" and a.get("href"):
            self.links.append(a["href"])
        if tag == "script" and a.get("type") == "application/ld+json":
            self.in_json = True
            self.json_buf = []

    def handle_endtag(self, tag):
        if tag == "title":
            self.in_title = False
        if tag == "h1":
            self.in_h1 = False
        if tag == "script" and self.in_json:
            self.jsonld.append("".join(self.json_buf))
            self.in_json = False

    def handle_data(self, data):
        if self.in_title:
            self.title.append(data)
        if self.in_h1 and self.h1:
            self.h1[-1] += data
        if self.in_json:
            self.json_buf.append(data)


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "AquadronePreviewCrawl/1.0"})
    with urllib.request.urlopen(req, timeout=40) as res:
        return res.status, res.geturl(), res.read()


def norm(url, page_url):
    absu = urllib.parse.urljoin(page_url, url)
    parts = urllib.parse.urlsplit(absu)
    if parts.netloc != HOST:
        return None
    path = urllib.parse.unquote(parts.path)
    if path.endswith(SKIP_EXT):
        return None
    if not path.endswith("/"):
        if "." in path.rsplit("/", 1)[-1]:
            return None
        path += "/"
    return urllib.parse.urlunsplit((parts.scheme, parts.netloc, urllib.parse.quote(path, safe="/%"), "", ""))


def main():
    queue = [BASE]
    seen = set()
    pages = {}
    broken = []
    while queue:
        url = queue.pop(0)
        if url in seen:
            continue
        seen.add(url)
        try:
            status, final, body = fetch(url)
        except Exception as e:
            broken.append((url, str(e)))
            continue
        if status != 200:
            broken.append((url, status))
            continue
        text = body.decode("utf-8", "replace")
        parser = Page()
        parser.feed(text)
        pages[url] = parser
        for href in parser.links:
            nxt = norm(href, final)
            if nxt and nxt.startswith(BASE) and nxt not in seen:
                queue.append(nxt)
        print(f"ok {len(pages)} {url}", flush=True)

    titles = defaultdict(list)
    descs = defaultdict(list)
    problems = []
    hreflang = {}
    for url, p in pages.items():
        title = re.sub(r"\s+", " ", "".join(p.title)).strip()
        h1s = [re.sub(r"\s+", " ", h).strip() for h in p.h1]
        titles[title].append(url)
        descs[p.desc.strip()].append(url)
        if len(h1s) != 1:
            problems.append(f"H1 count {len(h1s)} {url}")
        if "noindex" not in p.robots:
            problems.append(f"missing noindex {url}")
        if not p.desc.strip() and not url.rstrip("/").endswith("404.html"):
            problems.append(f"empty description {url}")
        missing_alt = [a for a in p.alts if a is None]
        if missing_alt:
            problems.append(f"img without alt {url} ({len(missing_alt)})")
        for blob in p.jsonld:
            try:
                json.loads(blob)
            except Exception as e:
                problems.append(f"JSON-LD {url} {e}")
        if not p.lang:
            problems.append(f"missing lang {url}")
        hreflang[url] = p.hreflang
        for href in p.links:
            nxt = norm(href, url)
            if nxt and nxt.startswith(BASE) and nxt not in pages and nxt not in {b[0] for b in broken}:
                try:
                    status, _, _ = fetch(nxt)
                    if status != 200:
                        broken.append((nxt, status))
                except Exception as e:
                    broken.append((nxt, str(e)))

    for title, urls in titles.items():
        if title and len(urls) > 1:
            problems.append(f"duplicate title {title!r} {urls}")
    for desc, urls in descs.items():
        if desc and len(urls) > 1:
            problems.append(f"duplicate description {urls}")

    for url, pairs in hreflang.items():
        by = {}
        for lang, href in pairs:
            by.setdefault(lang, []).append(href)
        for lang, hrefs in by.items():
            if len(set(hrefs)) > 1:
                problems.append(f"conflicting hreflang {lang} on {url}")
        for lang, href in pairs:
            target = href if href.endswith("/") else href
            other = pages.get(target) or pages.get(target + "/")
            if other is None:
                continue
            back = [h for l, h in other.hreflang if l == lang]
            # reciprocity: the other page should point its matching language back, and point this page's language here
        he = [h for l, h in pairs if l in ("he", "he-IL")]
        en = [h for l, h in pairs if l in ("en", "en-GB")]
        if he and en:
            en_url = en[0] if en[0].endswith("/") else en[0] + "/"
            en_page = pages.get(en_url)
            if en_page:
                back = [h for l, h in en_page.hreflang if l in ("he", "he-IL")]
                if back and url.rstrip("/") not in {b.rstrip("/") for b in back}:
                    problems.append(f"hreflang not reciprocal {url} -> {en_url}")

    print("\nPAGES", len(pages))
    print("BROKEN", len(broken))
    for item in broken:
        print(" broken", item)
    print("PROBLEMS", len(problems))
    for item in problems:
        print(" ", item)
    return 1 if broken or problems else 0


if __name__ == "__main__":
    raise SystemExit(main())
