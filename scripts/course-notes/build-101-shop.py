#!/usr/bin/env python3
"""Write the shop for the 101 Course Notes from the deck list.

    python3 scripts/course-notes/build-101-shop.py          # write
    python3 scripts/course-notes/build-101-shop.py --check  # CI: fail on drift

Every 101 deck has a printable notes PDF (render-101.mjs), sold at ₹149.
Eighty products are too many to keep in step by hand, so this writes all of
them from data/decks.json and data/course-notes-101.json (page counts from
the last render):

  products/notes-101/index.html           the catalogue, one row per deck
  products/notes-101/<slug>/index.html    one buy page per deck
  netlify/functions/submission-created.mjs  the FILES lines between the
                                          101-notes markers
  sitemap.xml and data/search-index.json  one entry per page
  101-courses/<slug>.html                 a buy link on the title slide, in
                                          the slide controls and on the closing
                                          slide, between notes-101 markers; the
                                          title tag "Free Forever" becomes
                                          "Course free forever"

A deck added to decks.json without a render fails here, so nothing is put on
sale that the order handler cannot deliver.
"""
import html
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PRICE = 149
QR = "/assets/images/upi/upi-notes-101-149.png"
TEMPLATE = ROOT / "products" / "notes-nothing-about-us" / "index.html"
HANDLER = ROOT / "netlify" / "functions" / "submission-created.mjs"
START, END = "  // 101-notes:start (written by build-101-shop.py)\n", "  // 101-notes:end\n"
E = html.escape

# What the builder adds to each deck. Everything sits between markers so a
# re-run replaces it rather than stacking a second copy.
DECK_CSS = ('<style id="notes-101">'
            '.title-tag.notes-buy{color:#fff;text-decoration:none;border-color:#38BDF8;background:rgba(14,165,233,0.22)}'
            '.title-tag.notes-buy:hover,.title-tag.notes-buy:focus-visible{background:rgba(14,165,233,0.4)}'
            '#nav .nav-notes{color:#fff;text-decoration:none;font-family:var(--font-mono);font-size:10px;letter-spacing:0.6px;'
            'text-transform:uppercase;padding:6px 10px;border-radius:14px;background:rgba(255,255,255,0.1);white-space:nowrap}'
            '#nav .nav-notes:hover,#nav .nav-notes:focus-visible{background:rgba(255,255,255,0.2)}'
            '@media print{.notes-buy{display:none !important}}'
            '</style>\n')
MARK = re.compile(r"<!--notes-101-->.*?<!--/notes-101-->", re.S)
FREE_TAGS = [('<span class="title-tag">Free Forever</span>', '<span class="title-tag">Course free forever</span>'),
             ('<span class="title-tag">Free forever</span>', '<span class="title-tag">Course free forever</span>'),
             ('<span class="title-tag">Free Access</span>', '<span class="title-tag">Course free to access</span>'),
             ('<span class="title-tag">Free access</span>', '<span class="title-tag">Course free to access</span>')]
CSS_MARK = re.compile(r'<style id="notes-101">.*?</style>\n')


def deck_with_link(text, slug, title):
    """The deck's HTML with its notes link, or None if it has nowhere to put it."""
    url = f"/products/notes-101/{slug}/"
    text = CSS_MARK.sub("", MARK.sub("", text))
    tags = '<div class="title-tags">'
    nav = text.find('<div id="nav"')
    if tags not in text or nav < 0 or "</head>" not in text:
        return None
    # The accessible name must contain the visible text (WCAG 2.5.3), so each
    # label starts with exactly what its link shows.
    label_tag = E(f"Course Notes PDF · ₹{PRICE}: buy the {title} course notes, a printable PDF")
    label_nav = E(f"Notes ₹{PRICE}: buy the {title} course notes, a printable PDF")
    text = text.replace(tags, tags + f'<!--notes-101--><a class="title-tag notes-buy" href="{url}" aria-label="{label_tag}">Course Notes PDF &middot; ₹{PRICE}</a><!--/notes-101-->', 1)
    nav = text.find('<div id="nav"')
    close = text.find("</div>", nav)
    text = text[:close] + f'<!--notes-101--> <a class="nav-notes notes-buy" href="{url}" aria-label="{label_nav}">Notes ₹{PRICE}</a>\n<!--/notes-101-->' + text[close:]
    # The closing slide: the reader who reached it is the likeliest buyer.
    cta = text.find('<div class="end-cta">')
    if cta < 0:
        return None
    close = text.find("</div>", cta)
    text = text[:close] + f'<!--notes-101--><a class="end-btn end-btn-secondary notes-buy" href="{url}" aria-label="{label_tag}">Course Notes PDF &middot; ₹{PRICE}</a><!--/notes-101-->' + text[close:]
    # A paid tag beside one reading "Free Forever" looks like a contradiction;
    # say which thing is free.
    for old, new in FREE_TAGS:
        text = text.replace(old, new)
    return text.replace("</head>", DECK_CSS + "</head>", 1)


def title_of(d):
    return html.unescape(d["title"])


def page(d, n):
    """One buy page."""
    t, slug = title_of(d), d["slug"]
    desc = html.unescape(d.get("desc", ""))
    secs = [html.unescape(s) for s in d.get("sections", [])]
    product = f"{t}, Course Notes (₹{PRICE})"
    meta = f"{t} course notes: all {d['slides']} slides, two to an A4 page, with a note written for every slide and two pages of notes and diagrams for each of the {len(secs)} sections. {n} pages. ₹{PRICE} via UPI."
    items = "\n".join(f"      <li>{E(s)}</li>" for s in secs)
    return f'''<main class="wrap" id="main">
  <p class="im-back"><a href="/products/notes-101/"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12H4m0 0 6-6m-6 6 6 6"/></svg>All 101 course notes</a></p>
  <span class="eyebrow">Course Notes · PDF · {d['slides']} slides</span>
  <h1 class="title">{E(t)}: course notes</h1>
  <p class="lede">{E(desc)} These are the notes for the whole <a href="{E(d['url'])}">{E(t)}</a> deck. Every slide is here, two to an A4 page, with a note written under it that explains it and tells you what to remember. Each section opens with two pages of its own: the main idea in plain words, a sketch-style diagram, the words to know, a worked example, the mistakes people make, and questions to check yourself.</p>
  <div class="buybar">
    <span class="price">₹{PRICE}</span>
    <a class="btn buy" href="#buy">Buy now →</a>
    <a class="btn ghost" href="#inside">See what's inside</a>
  </div>
<p class="note im-prod-sep" style="margin:.3rem 0 .8rem">Products are sold separately and are not included in Membership. <a href="/premium.html">See what Membership covers</a>.</p>
  <p class="note">PDF · {d['slides']} slides · {n} pages · delivered to your inbox within 24 hours of payment. The slides stay <a href="{E(d['url'])}">free to study online</a>. The notes are the paid part.</p>
  <div class="statgrid"><div class="s"><b>{len(secs)}</b> sections</div><div class="s"><b>{d['slides']}</b> slides, each with a note</div><div class="s"><b>{len(secs)}</b> diagrams and worked examples</div><div class="s"><b>Print-ready</b> A4 with room to write</div></div>

  <section class="blk" id="inside">
    <h2>What's inside: {len(secs)} sections</h2>
    <ul class="checklist">
{items}
    </ul>
    <p style="margin-top:1rem">The slides print as they appear in the deck, in colour, with text you can search and copy. The notes and section pages are set in a handwriting typeface, and the diagrams are drawn in a sketch style for these notes.</p>
  </section>

  <section class="blk" id="buy">
    <h2>Buy it: ₹{PRICE}</h2>
    <div class="pay">
      <div class="card">
        <h3 style="font-size:1.05rem;margin-bottom:.2rem">Pay by UPI</h3>
        <p class="note">Scan the code, or pay to the UPI ID below (amount ₹{PRICE}).</p>
        <div class="upi-id"><span id="upi">impactmojo@ibl</span><button onclick="copyUPI()">Copy</button></div>
        <img class="qr" src="{QR}" alt="UPI QR to pay ₹{PRICE} to impactmojo@ibl">
        <p class="note" style="margin-top:.5rem">Add your email in the payment note, or fill the form so we know where to send it.</p>
        <p style="margin-top:.6rem"><button class="btn ghost" id="waBtn" onclick="waOrder()" style="font-size:.85rem">Order on WhatsApp instead</button></p>
      </div>
      <div class="card">
        <h3 style="font-size:1.05rem;margin-bottom:.2rem">Confirm your order</h3>
        <p class="note">Paid? Tell us where to send the PDF. Delivered within 24 hours.</p>
        <form name="product-order" method="POST" data-netlify="true" netlify-honeypot="bot-field" onsubmit="return submitOrder(event)">
          <input type="hidden" name="form-name" value="product-order">
          <input type="hidden" name="product" value="{E(product)}">
          <p style="display:none"><label>Don't fill: <input name="bot-field"></label></p>
          <div class="field"><label for="nm">Name</label><input id="nm" name="name" required></div>
          <div class="field"><label for="em">Email (where we'll send the PDF)</label><input id="em" type="email" name="email" required></div>
          <div class="field"><label for="ref">UPI transaction / reference no.</label><input id="ref" name="upi_ref" placeholder="e.g. 4xxxxxxxxxxx" required></div>
          <button class="btn buy" type="submit" style="width:100%;justify-content:center">I've paid: send my notes</button>
          <div class="ok-msg" id="okMsg">✓ Order received. We'll verify the payment and email your PDF within 24 hours.</div>
        </form>
      </div>
    </div>
  </section>

  <section class="blk faq">
    <h2>FAQ</h2>
    <details><summary>What exactly do I get?</summary><p>One A4 PDF of {n} pages: a cover with the course outline, then for each of the {len(secs)} sections two pages of notes (the main idea, a diagram, words to know, a worked example, common mistakes and check questions with answers), followed by that section's slides two to a page with a note written under each. There is room in the margins and in a "my notes" area on every section page.</p></details>
    <details><summary>Are the slides free?</summary><p>Yes. <a href="{E(d['url'])}">Every slide is free online</a> and stays free. You pay for the notes: an explanation written for each slide, the section pages, the worked examples and the check questions, laid out to print and write on.</p></details>
    <details><summary>How fast is delivery?</summary><p>Within 24 hours of confirming payment, usually sooner. We check the UPI reference, then email you a private download link.</p></details>
    <details><summary>Can I share it?</summary><p>It is for your own and your organisation's learning: print it and use it in training. The slides carry a CC BY-NC-ND 4.0 licence, so please don't resell or repost the file.</p></details>
  </section>
</main>''', meta, product


def wrap(tpl, title, meta, url, main, wa):
    s = tpl
    s = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{E(meta)}">', s)
    s = re.sub(r'<meta property="og:title" content="[^"]*">', f'<meta property="og:title" content="{E(title)} | ImpactMojo">', s)
    s = re.sub(r'<meta property="og:description" content="[^"]*">', f'<meta property="og:description" content="{E(meta)}">', s)
    s = re.sub(r'<meta property="og:url" content="[^"]*">', f'<meta property="og:url" content="https://www.impactmojo.in{url}">', s)
    s = re.sub(r"<title>[^<]*</title>", f"<title>{E(title)} | ImpactMojo</title>", s)
    s = re.sub(r'<main class="wrap" id="main">.*?</main>', lambda m: main, s, flags=re.S)
    s = re.sub(r'var msg=encodeURIComponent\("[^"]*"\);', lambda m: "var msg=encodeURIComponent(" + json.dumps(wa, ensure_ascii=False) + ");", s)
    return s


def index_page(rows, pages):
    trs = "\n".join(
        f'      <tr data-q="{E((title_of(d) + " " + " ".join(html.unescape(x) for x in d.get("sections", []))).lower())}"><td><a href="/products/notes-101/{d["slug"]}/">{E(title_of(d))}</a></td><td>{d["slides"]}</td><td>{pages[d["slug"]]}</td><td><a class="btn ghost sm" href="/products/notes-101/{d["slug"]}/#buy">Buy ₹{PRICE}</a></td></tr>'
        for d in rows)
    return f'''<main class="wrap" id="main">
  <p class="im-back"><a href="/products.html"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12H4m0 0 6-6m-6 6 6 6"/></svg>All products</a></p>
  <span class="eyebrow">Course Notes · PDF · {len(rows)} courses</span>
  <h1 class="title">101 Course Notes</h1>
  <p class="lede">Every course in the ImpactMojo 101 series as printable A4 notes: all the slides, two to a page, with a note written under each, and two pages of diagram, worked example and check questions for every section. ₹{PRICE} each. The decks themselves stay <a href="/101-courses/">free online</a>.</p>
  <div class="field" style="max-width:420px"><label for="q">Find a course</label><input id="q" type="search" placeholder="e.g. regression, nutrition, caste" oninput="filt(this.value)"></div>
  <div class="tblwrap" tabindex="0" role="region" aria-label="101 Course Notes"><table class="n101">
    <thead><tr><th scope="col">Course</th><th scope="col">Slides</th><th scope="col">Pages</th><th scope="col"><span class="sr-only">Buy</span></th></tr></thead>
    <tbody>
{trs}
    </tbody>
  </table></div>
  <p class="note" id="none" hidden>No course matches that search.</p>
  <style>.n101{{width:100%;border-collapse:collapse;margin-top:1rem}}.n101 th,.n101 td{{text-align:left;padding:.55rem .6rem;border-bottom:1px solid var(--bd)}}.n101 th{{font-family:Inter;font-size:.8rem;text-transform:uppercase;letter-spacing:.06em;color:var(--mut)}}.n101 td:nth-child(2),.n101 td:nth-child(3){{font-family:'JetBrains Mono';font-size:.85rem;color:var(--tx2)}}.n101 td a{{color:#075985}}[data-theme="dark"] .n101 td a{{color:#7DD3FC}}@media (prefers-color-scheme: dark){{:root:not([data-theme="light"]) .n101 td a{{color:#7DD3FC}}}}.btn.sm{{padding:.35rem .8rem;font-size:.82rem}}.tblwrap{{overflow-x:auto}}.sr-only{{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}}#none[hidden]{{display:none}}</style>
  <script>function filt(v){{v=v.trim().toLowerCase();var n=0;document.querySelectorAll('.n101 tbody tr').forEach(function(r){{var s=!v||r.dataset.q.indexOf(v)>-1;r.hidden=!s;if(s)n++;}});document.getElementById('none').hidden=n>0;}}</script>
</main>'''


def link_deck(text, slug):
    """For scripts/deck-builder/build.py: the deck with its notes link, if it is on sale."""
    pages = json.loads((ROOT / "data/course-notes-101.json").read_text(encoding="utf-8"))
    decks = json.loads((ROOT / "data/decks.json").read_text(encoding="utf-8"))["decks"]
    d = next((d for d in decks if d["slug"] == slug), None)
    if d is None or slug not in pages:
        return text
    return deck_with_link(text, slug, title_of(d)) or text



def _load(name):
    """Another script, used by this one: the share tags (so a rebuild keeps the
    canonical, Open Graph and card tags) and the covers on the buy pages."""
    import importlib.util as _u
    _sp = _u.spec_from_file_location(name.split("/")[-1].replace("-", "_")[:-3], ROOT / "scripts" / name)
    _m = _u.module_from_spec(_sp)
    _sp.loader.exec_module(_m)
    return _m


def main():
    check = "--check" in sys.argv
    decks = json.loads((ROOT / "data/decks.json").read_text(encoding="utf-8"))["decks"]
    pages = json.loads((ROOT / "data/course-notes-101.json").read_text(encoding="utf-8"))
    missing = [d["slug"] for d in decks if d["slug"] not in pages]
    if missing:
        sys.exit("FAIL - no rendered notes for: " + ", ".join(missing))
    tpl = TEMPLATE.read_text(encoding="utf-8")
    want, files_lines, search, urls = {}, [], [], []
    rows = sorted(decks, key=lambda d: title_of(d).lower())
    for d in rows:
        n = pages[d["slug"]]["pages"]
        main_html, meta, product = page(d, n)
        url = f"/products/notes-101/{d['slug']}/"
        t = title_of(d)
        want[ROOT / url.strip("/") / "index.html"] = wrap(tpl, f"{t}: Course Notes (PDF)", meta, url, main_html,
                                                           f"Hi ImpactMojo, I'd like to buy the {t} Course Notes (₹{PRICE}). I've paid by UPI; here is my reference: ")
        files_lines.append(f'  {json.dumps(product[: -len(f" (₹{PRICE})")], ensure_ascii=False)}: "ImpactMojo-101-Notes-{d["slug"]}.pdf",\n')
        search.append({"id": f"N101-{d['slug']}", "title": f"{t}: Course Notes (PDF)", "description": meta, "type": "product",
                       "category": "101 Course Notes", "url": url, "tags": ["notes", "paid", f"₹{PRICE}", "101"]})
        urls.append(url)
    idx_meta = f"All {len(rows)} ImpactMojo 101 courses as printable A4 course notes: every slide with a note written under it, and a diagram, worked example and check questions for every section. ₹{PRICE} each."
    want[ROOT / "products/notes-101/index.html"] = wrap(tpl, "101 Course Notes (PDF)", idx_meta, "/products/notes-101/", index_page(rows, {k: v["pages"] for k, v in pages.items()}), "Hi ImpactMojo, I'd like to buy 101 Course Notes. I've paid by UPI; here is my reference: ")
    search.insert(0, {"id": "N101-index", "title": "101 Course Notes (PDF)", "description": idx_meta, "type": "product",
                      "category": "101 Course Notes", "url": "/products/notes-101/", "tags": ["notes", "paid", f"₹{PRICE}", "101"]})
    urls.insert(0, "/products/notes-101/")

    # the decks themselves
    nowhere = []
    for d in rows:
        dp = ROOT / d["url"].lstrip("/")
        new = deck_with_link(dp.read_text(encoding="utf-8"), d["slug"], title_of(d))
        if new is None:
            nowhere.append(d["slug"])
        else:
            want[dp] = new
    if nowhere:
        sys.exit("FAIL - no title tags, slide controls or closing buttons to carry the notes link in: " + ", ".join(nowhere))

    # handler FILES block
    h = HANDLER.read_text(encoding="utf-8")
    i, j = h.find(START), h.find(END)
    if i < 0 or j < 0:
        sys.exit("FAIL - 101-notes markers missing from FILES in " + HANDLER.name)
    new_h = h[: i + len(START)] + "".join(files_lines) + h[j:]
    want[HANDLER] = new_h

    # search index: replace every N101- row
    si_path = ROOT / "data/search-index.json"
    si = json.loads(si_path.read_text(encoding="utf-8"))
    kept = [e for e in si if not str(e.get("id", "")).startswith("N101-")]
    at = max((k for k, e in enumerate(kept) if str(e.get("url", "")).startswith("/products/notes-")), default=len(kept) - 1) + 1
    want[si_path] = json.dumps(kept[:at] + search + kept[at:], ensure_ascii=False, indent=2) + "\n"

    # sitemap
    sm_path = ROOT / "sitemap.xml"
    sm = re.sub(r"  <url><loc>https://www\.impactmojo\.in/products/notes-101/[^<]*</loc>[^\n]*\n", "", sm_path.read_text(encoding="utf-8"))
    # After the last flagship notes entry, not at the end: build-theories.py
    # owns the block before </urlset>, and two builders appending there undo
    # each other.
    last = [m.end() for m in re.finditer(r"  <url><loc>https://www\.impactmojo\.in/products/notes-[^<]*</loc>[^\n]*\n", sm)]
    k = last[-1] if last else sm.rindex("</urlset>")
    want[sm_path] = sm[:k] + "".join(f"  <url><loc>https://www.impactmojo.in{u.lower()}</loc><lastmod>2026-10-10</lastmod></url>\n" for u in urls) + sm[k:]

    share = _load("build-social-tags.py")
    covers = _load("product-covers/buy-pages.py")
    for p in list(want):
        if p.suffix == ".html" and "/products/notes-101/" in p.as_posix():
            slug = p.parent.name
            want[p] = share.apply(p.relative_to(ROOT).as_posix(), covers.dress(want[p], ["101/" + d["slug"] for d in rows[4:8]] if slug == "notes-101" else f"101/{slug}.webp"))
    stale = []
    for p, text in want.items():
        cur = p.read_text(encoding="utf-8") if p.exists() else None
        if cur != text:
            stale.append(p.relative_to(ROOT).as_posix())
            if not check:
                p.parent.mkdir(parents=True, exist_ok=True)
                p.write_text(text, encoding="utf-8")
    on_disk = {p for p in (ROOT / "products/notes-101").glob("*/index.html")}
    extra = sorted(p.relative_to(ROOT).as_posix() for p in on_disk if p not in want)
    if check:
        if stale or extra:
            print("FAIL - 101 Course Notes shop is out of step with data/decks.json")
            for s in stale:
                print("  stale: " + s)
            for s in extra:
                print("  page for a deck that no longer exists: " + s)
            sys.exit(1)
        print("PASS - %d 101 Course Notes pages, handler and listings in step" % len(rows))
    else:
        print("wrote %d files (%d products)" % (len(stale), len(rows)))


if __name__ == "__main__":
    main()
