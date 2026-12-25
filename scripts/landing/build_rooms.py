#!/usr/bin/env python3
"""Write the Data Room, the Dataverse, the reading companions, the Deep Dives and
the handouts pages from the site's own data.

  python3 scripts/landing/build_rooms.py          write the pages
  python3 scripts/landing/build_rooms.py --only DeepDives/index.html   write one page
  python3 scripts/landing/build_rooms.py --check  fail if a page or a picture is stale
  python3 scripts/landing/build_rooms.py --art    print every drawn picture as JSON,
                                                  for scripts/landing/draw_rooms.mjs

After adding a companion, a Deep Dive or a handout: add it to its data file
(data/reading-companions.json, data/deep-dives.json, data/handouts-cards.json),
run this, then node scripts/landing/draw_rooms.mjs for its picture (Deep Dives have none).
By the numbers is written by scripts/by-the-numbers/build.py."""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from rooms import books, dataverse, dives, handouts, room  # noqa: E402
from rooms.lib import ART_DIR, ROOT, fail, page, scripts  # noqa: E402
from rooms.subjects import MAP  # noqa: E402

TRANSLATE = ["/js/translate-sarvam.js defer", "/js/site-chrome.js defer", "/js/planes.js defer"]
ACCOUNT = ["/js/theme.js", "/js/vendor/supabase-js-2.114.0.js", "/js/state-manager.js", "/js/config.js", "/js/auth.js"]


def build():
    """Every file this script owns, and every picture the pages show."""
    out, pics = {}, []
    # The pages that read a file another page's builder writes come after it.
    main, js = room.build()
    out["explorers.html"] = page("explorers.html", main, js + "\n" + scripts("explorers.html", TRANSLATE))
    main, js, map_file = dataverse.build()
    out[MAP] = map_file
    out["dataverse.html"] = page("dataverse.html", main, js + "\n" + scripts("dataverse.html", ["/js/auto-refresh.js defer"] + ACCOUNT + TRANSLATE))
    main, js, p, missing = books.build()
    pics += p
    f = "BookSummaries/index.html"
    out[f] = page(f, main, js + "\n" + scripts(f, ["/js/state-manager.js defer", "/js/config.js defer", "/js/auth.js defer", "/js/theme.js"] + TRANSLATE))
    main, js, p, ld = dives.build()
    pics += p
    f = "DeepDives/index.html"
    out[f] = page(f, main, js + "\n" + scripts(f, [f"{n} defer" for n in ACCOUNT[1:]] + TRANSLATE), ld, ["/css/landing-dives.css"])
    main, js, p = handouts.build()
    pics += p
    out["handouts.html"] = page("handouts.html", main, js + "\n" + scripts("handouts.html", ["/js/auto-refresh.js defer"] + ACCOUNT + TRANSLATE))
    return out, pics, missing


def main():
    out, pics, missing = build()
    if "--art" in sys.argv:
        print(json.dumps(pics, ensure_ascii=False))
        return
    if "--check" in sys.argv:
        stale = [f for f, text in out.items() if not (ROOT / f).exists() or (ROOT / f).read_text(encoding="utf-8") != text]
        if stale:
            fail("stale: " + ", ".join(stale) + ". Run python3 scripts/landing/build_rooms.py")
        want = {p["file"] for p in pics}
        have = {str(p.relative_to(ROOT)) for p in (ROOT / ART_DIR).rglob("*.webp")}
        if want != have:
            fail(f"{len(want - have)} pictures are not drawn and {len(have - want)} are left over, such as "
                 f"{sorted(want ^ have)[0]}. Run node scripts/landing/draw_rooms.mjs")
        print(f"PASS - {len(out)} files and {len(pics)} pictures are current")
        return
    if "--only" in sys.argv:
        only = sys.argv[sys.argv.index("--only") + 1]
        if only not in out:
            fail(f"{only} is not written by this script")
        out, missing = {only: out[only]}, []
    for f, text in out.items():
        (ROOT / f).write_text(text, encoding="utf-8")
        print(f"{f}: {len(text.encode()):,} bytes")
    if missing:
        print("Companion files that no shelf lists:", ", ".join(missing))


if __name__ == "__main__":
    main()
