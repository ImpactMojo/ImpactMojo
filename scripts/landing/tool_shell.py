"""The frame shared by the NudgeKit and survey instrument pages: head, share
block, stylesheets and closing scripts. The pages' own content is written by
build_nudgekit.py and build_survey_instruments.py."""
import hashlib
import html
import importlib.util
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "scripts" / "landing"))

GTAG = ("window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());"
        "gtag('consent','default',{analytics_storage:(function(){try{var v=localStorage.getItem('im-analytics-consent');"
        "if(v==='granted'||v==='denied')return v;if(localStorage.getItem('cookieConsent')==='true')return 'granted'}"
        "catch(e){}return 'denied'})(),ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});"
        "gtag('config','G-JRCMEB9TBW');")


def e(s):
    return html.escape(str(s), quote=True)


def stamped(ref):
    return "%s?v=%s" % (ref, hashlib.md5((ROOT / ref[1:]).read_bytes()).hexdigest()[:8])


def words(n):
    small = ("zero one two three four five six seven eight nine ten eleven twelve").split()
    return small[n] if n < len(small) else "{:,}".format(n)


def page(path, name, title, desc, og_title, css, body, inline, ld=""):
    spec = importlib.util.spec_from_file_location("bst", ROOT / "scripts" / "build-social-tags.py")
    share = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(share)
    text = "\n".join([
        '<!DOCTYPE html>', '<html lang="en">', '<head>', '<meta charset="UTF-8">',
        '<meta name="viewport" content="width=device-width, initial-scale=1.0">',
        '<title>%s</title>' % e(title),
        '<meta name="description" content="%s">' % e(desc),
        '<meta property="og:title" content="%s">' % e(og_title),
        '<meta property="og:description" content="%s">' % e(desc),
        '<meta name="im-page" content="%s">' % e(name),
        '<meta name="robots" content="index, follow">',
        *([ld] if ld else []),
        '<script async src="%s"></script>' % stamped("/js/ga-load.js"),
        '<script>%s</script>' % GTAG,
        '<link href="/assets/images/favicon.png" rel="icon" type="image/png">',
        '<link href="/assets/images/apple-touch-icon.png" rel="apple-touch-icon">',
        *('<link rel="stylesheet" href="%s">' % stamped(c) for c in
          ("/css/fonts.css", "/css/site-chrome.css", "/css/landing.css", css)),
        '<script src="%s"></script>' % stamped("/js/theme.js"),
        '</head>', '<body class="lp">',
        '<a href="#main-content" class="skip-link">Skip to content</a>',
        '<main class="page" id="main-content">', body, '</main>',
        '<script>%s</script>' % inline,
        *('<script src="%s" defer></script>' % stamped(s) for s in
          ("/js/translate-sarvam.js", "/js/site-chrome.js", "/js/search.js", "/js/planes.js")),
        '</body>', '</html>', ''])
    return share.apply(path, text)


def finish(path, text, done):
    """Write the page, or with --check fail when the file differs."""
    f = ROOT / path
    if "--check" in sys.argv[1:]:
        if not f.exists() or f.read_text(encoding="utf-8") != text:
            print("FAIL - %s is not what its builder writes. Run python3 %s" % (path, sys.argv[0]))
            sys.exit(1)
        print("PASS - " + done)
        return
    f.write_text(text, encoding="utf-8")
    print("wrote %s: %s" % (path, done))
