#!/usr/bin/env python3
"""Every card on blog.html has a picture that exists, with words for it, and its post's own title.

On 25 December 2026 fifteen of the first cards on the page showed a grey icon,
because the last fifteen posts skipped the picture and nothing noticed. Draw one in
scripts/blog-covers/covers.mjs, then run scripts/blog-covers/render.mjs. The same day two cards were
found carrying the titles and summaries of posts that do not exist (#1500).
"""
import html
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def words(markup):
    text = html.unescape(re.sub(r"<[^>]+>", "", markup))
    return re.sub(r"\W+", " ", text).strip().lower()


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
        elif not (ROOT / src[1].lstrip("/")).is_file():
            errors.append(f"{slug}: {src[1]} is not in the repository")
        elif not alt:
            errors.append(f"{slug}: the picture has no alt text")
        page_file = ROOT / "blog" / f"{slug}.html"
        title = re.search(r'<h2 class="blog-card-title">.*?</h2>', card, re.S)
        heading = page_file.is_file() and re.search(r"<h1.*?</h1>", page_file.read_text(encoding="utf-8"), re.S)
        if not (title and heading):
            errors.append(f"{slug}: no title on the card, or no h1 in the post")
        elif words(title[0]) != words(heading[0]):
            errors.append(f"{slug}: the card and the post have different titles")
    for post in sorted((ROOT / "blog").glob("*.html")):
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
