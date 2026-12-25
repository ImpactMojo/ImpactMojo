#!/usr/bin/env python3
"""Every card on blog.html has a picture that exists, with words for it, and its post's own title.

On 25 December 2026 fifteen of the first cards on the page showed a grey icon,
because the last fifteen posts skipped the picture and nothing noticed. Draw one in
scripts/blog-covers/covers.mjs, then run scripts/blog-covers/render.mjs. A cover's address carries
?v= and the first eight characters of its md5, so a redrawn cover reaches a reader who has the old
one; the check fails if the two differ, on the page and in the posts. The same day two cards were
found carrying the titles and summaries of posts that do not exist (#1500).
"""
import hashlib
import html
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def words(markup):
    text = html.unescape(re.sub(r"<[^>]+>", "", markup))
    return re.sub(r"\W+", " ", text).strip().lower()


def stamp(src, base):
    """The picture's file, and what is wrong with the version in its address."""
    path, _, version = src.partition("?v=")
    file = (ROOT if path.startswith("/") else base) / path.lstrip("/")
    if not file.is_file():
        return f"{path} is not in the repository"
    want = hashlib.md5(file.read_bytes()).hexdigest()[:8]
    return None if version == want else f"{path} needs ?v={want} (run scripts/blog-covers/render.mjs)"


def main():
    page = (ROOT / "blog.html").read_text(encoding="utf-8")
    cards = re.findall(r'<article class="blog-card".*?</article>', page, re.S)
    errors = []
    if len(cards) < 40:
        errors.append(f"only {len(cards)} cards found: has the markup changed?")
    listed = set()
    for card in cards:
        link = re.search(r'href="blog/([^"#?]+)\.html"', card)
        slug = link[1] if link else "(no link)"
        listed.add(slug)
        img = re.search(r'<img[^>]*>', card)
        src = re.search(r'src="([^"]+)"', img[0]) if img else None
        alt = re.search(r'alt="([^"]+)"', img[0]) if img else None
        if not src:
            errors.append(f"{slug}: the card has no picture")
        elif stamp(src[1], ROOT):
            errors.append(f"{slug}: {stamp(src[1], ROOT)}")
        elif not alt:
            errors.append(f"{slug}: the picture has no alt text")
        page_file = ROOT / "blog" / f"{slug}.html"
        title = re.search(r'<h[23] class="blog-card-title">.*?</h[23]>', card, re.S)
        heading = page_file.is_file() and re.search(r"<h1.*?</h1>", page_file.read_text(encoding="utf-8"), re.S)
        if not (title and heading):
            errors.append(f"{slug}: no title on the card, or no h1 in the post")
        elif words(title[0]) != words(heading[0]):
            errors.append(f"{slug}: the card and the post have different titles")
    for post in sorted((ROOT / "blog").glob("*.html")):
        for src in re.findall(r'<img[^>]*src="([^"]*/cover\.jpg[^"]*)"', post.read_text(encoding="utf-8")):
            if stamp(src, post.parent):
                errors.append(f"{post.stem}: {stamp(src, post.parent)}")
        if post.stem != "index" and post.stem not in listed:
            errors.append(f"{post.stem}: the post has no card on blog.html")
    if errors:
        print("FAIL")
        print("\n".join("  " + e for e in errors))
        return 1
    print(f"PASS: {len(cards)} blog cards, each with a picture and the title of its post")
    return 0


if __name__ == "__main__":
    sys.exit(main())
