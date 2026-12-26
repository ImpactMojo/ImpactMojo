"""Shared parts of the section-page builders: text helpers, the page head and
the frame around <main class="page">."""
import hashlib
import html
import importlib.util
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
COUNTS = json.loads((ROOT / "data" / "counts.json").read_text(encoding="utf-8"))
OWN_CSS = "/css/landing-courses.css"

ONES = ("zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen "
        "sixteen seventeen eighteen nineteen").split()
TENS = "x x twenty thirty forty fifty sixty seventy eighty ninety".split()


def words(n):
    """23 -> 'twenty-three', for a count that opens a sentence."""
    if n < 20:
        return ONES[n]
    if n < 100:
        return TENS[n // 10] + ("-" + ONES[n % 10] if n % 10 else "")
    raise ValueError(n)


def esc(s):
    return html.escape(s, quote=True)


def text(fragment):
    """The words in a piece of HTML."""
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", fragment))).strip()


def read(rel):
    return (ROOT / rel).read_text(encoding="utf-8")


def one(pattern, s, what):
    m = re.search(pattern, s, re.S)
    if not m:
        raise SystemExit("FAIL - could not find %s" % what)
    return m.group(1)


def module(name, rel):
    spec = importlib.util.spec_from_file_location(name, ROOT / rel)
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


def stamp(page):
    """Add the content hash to each stylesheet and script, as stamp-assets.py does."""
    def sub(m):
        f = ROOT / m.group(2).lstrip("/")
        return '%s="%s?v=%s"' % (m.group(1), m.group(2), hashlib.md5(f.read_bytes()).hexdigest()[:8])
    return re.sub(r'(href|src)="(/(?:css|js)/[A-Za-z0-9._-]+\.(?:css|js))(?:\?v=[0-9a-f]+)?"', sub, page)


def unstamp(s):
    return re.sub(r"\?v=[0-9a-f]+", "", s or "")


def clean_head(head):
    """Keep a page's own title, share tags, structured data and analytics, and
    point it at the shared stylesheets."""
    head = head.split("</head>")[0]
    head = re.sub(r"\n?<style>.*?</style>\n?", "\n", head, flags=re.S)
    head = re.sub(r'\s*<link rel="stylesheet" href="/css/(?:plain-hero|code-studio|fundamentals|landing|landing-courses)\.css[^>]*>', "", head)
    head = re.sub(r'\s*<link rel="stylesheet" href="%s[^>]*>' % re.escape(OWN_CSS), "", head)
    head = re.sub(r'\s*<script src="/js/theme\.js[^>]*></script>', "", head)
    head = re.sub(r"\n{3,}", "\n\n", head).rstrip()
    return (head + '\n<link rel="stylesheet" href="/css/landing.css">\n<link rel="stylesheet" href="%s">\n'
            '<script src="/js/theme.js"></script>\n</head>\n' % OWN_CSS)


def page(head, main, script=""):
    if "\u2014" in main + script:
        raise SystemExit("FAIL - an em dash reached the page")
    js = "<script>\n%s</script>\n" % script if script else ""
    return stamp(clean_head(head) + '<body class="lp">\n<a class="lp-skip" href="#main-content">Skip to content</a>\n'
                 '<main class="page" id="main-content" tabindex="-1">\n%s\n</main>\n%s'
                 '<script src="/js/translate-sarvam.js" defer></script>\n'
                 '<script src="/js/site-chrome.js" defer></script>\n<script src="/js/planes.js" defer></script>\n</body>\n</html>\n' % (main.strip(), js))
