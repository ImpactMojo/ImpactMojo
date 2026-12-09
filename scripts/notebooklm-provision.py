#!/usr/bin/env python3
"""
notebooklm-provision.py: one study-companion notebook per flagship course,
filled with the course's open-access readings.

  python3 scripts/notebooklm-provision.py manifest           write data/notebooklm-sources.json
  python3 scripts/notebooklm-provision.py manifest --check   fail if it is stale (needs no login)
  python3 scripts/notebooklm-provision.py plan               what provision would do, offline
  python3 scripts/notebooklm-provision.py provision          create missing notebooks and add sources
  python3 scripts/notebooklm-provision.py provision --only llms --dry-run

`provision` needs notebooklm-py and a one-time `notebooklm login` on the
machine that runs it (see docs/notebooklm-setup.md). It is safe to run again:
a notebook already in the registry is reused, and a URL the notebook already
holds is skipped.

The manifest is generated from data/course-readings.json (only readings marked
"open") and from the course's own pages. Papers that need a library login or a
purchase are never sent. NotebookLM caps the number of sources per notebook, so
the manifest keeps at most --max-sources per course, own pages first and then
readings in module order, and records how many it had to leave out.
"""

import argparse, asyncio, json, os, re, sys
from urllib.parse import urlparse

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, ".."))
READINGS = os.path.join(ROOT, "data", "course-readings.json")
REGISTRY = os.path.join(ROOT, "data", "notebooklm-registry.json")
MANIFEST = os.path.join(ROOT, "data", "notebooklm-sources.json")
PROGRESS_JS = os.path.join(ROOT, "js", "course-progress.js")
SITE = "https://www.impactmojo.in"
DEFAULT_CAP = 45          # leave headroom under the per-notebook limit; confirm the limit on your plan
BATCH = 10


def load(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def save(path, data):
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
        f.write("\n")


def course_names():
    """Course titles from COURSE_NAMES in js/course-progress.js."""
    src = open(PROGRESS_JS, encoding="utf-8").read()
    block = re.search(r"const COURSE_NAMES = \{(.*?)\n\s*\};", src, re.S).group(1)
    names = {}
    for m in re.finditer(r"""^\s*['"]?([\w-]+)['"]?\s*:\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)")""", block, re.M):
        names[m.group(1)] = (m.group(2) if m.group(2) is not None else m.group(3)).replace("\\'", "'")
    return names


def fetch_url(url):
    """Direct-PDF form for arXiv abstract pages; everything else unchanged."""
    m = re.match(r"https?://arxiv\.org/abs/([\w.\-/]+)$", url)
    return f"https://arxiv.org/pdf/{m.group(1)}" if m else url


def registry_key(slug, registry):
    """Registry keys are lower case ('sel', 'powerbi'); course slugs are not."""
    for key in registry["notebooks"]:
        if key.lower() == slug.lower():
            return key
    return slug.lower()


def build_manifest(cap):
    readings = load(READINGS)
    readings = readings.get("courses", readings)
    registry = load(REGISTRY)
    names = course_names()
    out = {"max_sources": cap, "courses": {}}
    for slug, course in readings.items():
        key = registry_key(slug, registry)
        title = (registry["notebooks"].get(key, {}) or {}).get("title") or names.get(slug) or names.get(key) or slug
        # Netlify lowercases paths, and the Power BI course has no index page
        home = "powerbi.html" if slug.lower() == "powerbi" else ""
        own = [{"url": f"{SITE}/courses/{slug.lower()}/{p}", "label": lbl, "own": True}
               for p, lbl in ((home, "Course page"), ("lexicon.html", "Lexicon"), ("readings.html", "Reading list"))]
        seen, papers, skipped_access = set(), [], 0
        for mod in course["modules"]:
            for r in mod["readings"]:
                if r["access"] != "open":
                    skipped_access += 1
                    continue
                url = fetch_url(r["url"])
                if url in seen:
                    continue
                seen.add(url)
                papers.append({"url": url, "label": r["cite"], "module": mod["n"], "own": False})
        room = max(cap - len(own), 0)
        out["courses"][slug] = {
            "registry_key": key,
            "title": title,
            "sources": own + papers[:room],
            "open_readings": len(papers),
            "left_out_for_cap": max(len(papers) - room, 0),
            "not_open_access": skipped_access,
        }
    return out


def cmd_manifest(args):
    new = build_manifest(args.max_sources)
    if args.check:
        old = load(MANIFEST) if os.path.exists(MANIFEST) else None
        if old != new:
            print("FAIL: data/notebooklm-sources.json is stale. Run: python3 scripts/notebooklm-provision.py manifest")
            return 1
        print(f"PASS: manifest current for {len(new['courses'])} courses")
        return 0
    save(MANIFEST, new)
    cmd_plan(args, new)
    return 0


def cmd_plan(args, manifest=None):
    manifest = manifest or load(MANIFEST)
    registry = load(REGISTRY)
    print(f"{'course':<20}{'notebook':<10}{'sources':>8}{'open':>6}{'cut':>5}{'not open':>10}")
    tot = 0
    for slug, c in manifest["courses"].items():
        have = bool(registry["notebooks"].get(c["registry_key"], {}).get("id"))
        print(f"{slug:<20}{('exists' if have else 'CREATE'):<10}{len(c['sources']):>8}{c['open_readings']:>6}{c['left_out_for_cap']:>5}{c['not_open_access']:>10}")
        tot += len(c["sources"])
    print(f"\n{len(manifest['courses'])} courses, {tot} sources in all (cap {manifest['max_sources']} per notebook)")
    return 0


async def cmd_provision(args):
    manifest = load(MANIFEST)
    registry = load(REGISTRY)
    slugs = [s for s in manifest["courses"] if not args.only or s.lower() == args.only.lower()]
    if not slugs:
        print(f"No course matches {args.only!r}")
        return 1
    if args.dry_run:
        cmd_plan(args, {"max_sources": manifest["max_sources"], "courses": {s: manifest["courses"][s] for s in slugs}})
        print("\nDry run: nothing created or added.")
        return 0
    from notebooklm import NotebookLMClient
    failed = 0
    async with NotebookLMClient.from_storage(timeout=120.0) as client:
        for slug in slugs:
            c = manifest["courses"][slug]
            entry = registry["notebooks"].setdefault(c["registry_key"], {"id": None, "title": c["title"], "url": None, "status": "pending"})
            if not entry.get("id"):
                nb = await client.notebooks.create(c["title"])
                entry.update({"id": nb.id, "title": c["title"], "url": f"https://notebooklm.google.com/notebook/{nb.id}"})
                entry.pop("status", None)
                save(REGISTRY, registry)          # keep the ID even if a later step fails
                print(f"[{slug}] created notebook {nb.id}")
            else:
                print(f"[{slug}] using notebook {entry['id']}")
            held = {s.url for s in await client.sources.list(entry["id"]) if getattr(s, "url", None)}
            todo = [s["url"] for s in c["sources"] if s["url"] not in held]
            print(f"[{slug}] {len(held)} sources already there, adding {len(todo)}")
            for n, url in enumerate(todo, 1):
                try:
                    await client.sources.add_url(entry["id"], url)
                except Exception as e:      # one bad link must not stop the run
                    failed += 1
                    print(f"    not added: {url}  ({type(e).__name__})")
                if n % 10 == 0:
                    print(f"[{slug}] {n}/{len(todo)}")
    print(f"\nDone. {failed} source(s) were refused; the notebooks are otherwise filled.")
    return 0


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = p.add_subparsers(dest="cmd", required=True)
    m = sub.add_parser("manifest"); m.add_argument("--check", action="store_true"); m.add_argument("--max-sources", type=int, default=DEFAULT_CAP)
    sub.add_parser("plan")
    r = sub.add_parser("provision"); r.add_argument("--only"); r.add_argument("--dry-run", action="store_true")
    args = p.parse_args()
    if args.cmd == "manifest":
        return cmd_manifest(args)
    if args.cmd == "plan":
        return cmd_plan(args)
    return asyncio.run(cmd_provision(args))


if __name__ == "__main__":
    sys.exit(main())
