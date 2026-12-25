#!/usr/bin/env python3
"""Put each product's cover on its buy page.

  python3 scripts/product-covers/buy-pages.py           # write
  python3 scripts/product-covers/buy-pages.py --check   # CI: fail on a page out of step

Every page under products/ gets the link to css/buy-page.css and, between the
cover markers, its picture and a short note. The 101 Course Notes pages are
written by scripts/course-notes/build-101-shop.py, which calls dress() here.
Raise V when the pictures are drawn again: the asset stamps do not cover them.
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
V = 7
LINK = '<link rel="stylesheet" href="/css/buy-page.css">'
KIT = ["survey-design-workbook", "logframe", "tor-template", "budget"]
MARK = re.compile(r"\n?<!--cover-->.*?<!--/cover-->", re.S)


def dress(text, cover):
    """The page with its cover. cover is a path under assets/images/products/, or
    the slugs of the files in a bundle, which are shown as a fan."""
    text = MARK.sub("", text)
    if "/css/buy-page.css" not in text:
        text = text.replace("</head>", LINK + "\n</head>", 1)
    if isinstance(cover, list):
        pics = "".join(f'<img src="/assets/images/products/{c}.webp?v={V}" width="720" height="960" alt="" decoding="async">' for c in cover)
        fig = f'<figure class="bcover fan">{pics}</figure>'
    elif not (ROOT / "assets/images/products" / cover).exists():
        sys.exit(f"FAIL - no picture for {cover}: run scripts/product-covers/render.mjs")
    else:
        fig = f'<figure class="bcover"><img src="/assets/images/products/{cover}?v={V}" width="720" height="960" alt="" decoding="async"></figure>'
    look = "#sample" if 'id="sample"' in text else "#inside" if 'id="inside"' in text else None
    first = f'<a href="{look}">See what is in it</a> before you decide, or ' if look else ""
    all_ = '<a href="/products.html">look at everything on sale</a>.'
    note = first + all_ if first else all_.replace("look at", "Look at")
    main = re.search(r'<main class="wrap" id="main">', text)
    text = (text[:main.end()] + f'\n<!--cover-->{fig}<!--/cover-->' + text[main.end():])
    at = text.find('<section class="blk', main.end())
    return text[:at].rstrip(" ") + f'<!--cover--><aside class="bnote" aria-label="Before you buy"><p>{note}</p></aside><!--/cover-->\n' + text[at:]


def inside(text):
    """The files a bundle's own table lists, up to four, that have a picture."""
    rows = re.findall(r'<td><a href="/products/([a-z0-9-]+)/"', text) or re.findall(r'href="/products/([a-z0-9-]+)/"', text)
    rows = rows or KIT if "Evaluation Essentials Kit" in text else rows
    return [r for r in dict.fromkeys(rows) if (ROOT / f"assets/images/products/{r}.webp").exists()][:4] or sys.exit("FAIL - a buy page has no picture and lists no files")


def main():
    check, stale = "--check" in sys.argv, []
    for p in sorted((ROOT / "products").glob("*/index.html")):
        if p.parent.name == "notes-101":
            continue
        old = p.read_text(encoding="utf-8")
        pic = p.parent.name + ".webp"
        new = dress(old, pic if (ROOT / "assets/images/products" / pic).exists() else inside(old))
        if new != old:
            stale.append(p.parent.name)
            if not check:
                p.write_text(new, encoding="utf-8")
    if check and stale:
        sys.exit("FAIL - run scripts/product-covers/buy-pages.py; out of step: " + ", ".join(stale))
    print("PASS - every buy page carries its cover" if check else f"wrote {len(stale)} pages")


if __name__ == "__main__":
    main()
