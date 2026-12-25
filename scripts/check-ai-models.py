#!/usr/bin/env python3
"""Fail when a page or script calls an AI model its provider has switched off.

A retired model does not break a page. The request comes back as an error and
the reader sees no answer, so between June and December 2026 the Advisory Board
and the question box in the reading companions were partly silent (#1526), and
VaniScribe posted to an address that answered 404 (#1528).

This reads names only. It cannot tell that a model listed nowhere here has been
retired since, so read the providers' deprecation pages twice a year and add to
RETIRED. Last read 25 December 2026.
"""
import re, subprocess, sys

RETIRED = {
    r"gemini-(1\.[05]|2\.0)-[a-z0-9.-]+": "Google, 1 June 2026 or earlier",
    r"gemini-2\.5-(flash|pro)(?!-lite)\b": "Google, 1 December 2026",
    r"llama-3\.1-8b-instant|llama-3\.3-70b-versatile": "Groq, 16 August 2026",
    r"llama-4-scout[a-z0-9-]*": "Groq, 17 July 2026",
    r"gpt-4o(-mini)?\b": "OpenAI, 14 October 2026",
    r"saarika:v[0-9.]+|saaras:v2(\.5)?\b": "Sarvam AI, replaced by saaras:v4",
    r"api\.sarvam\.ai/speech-to-text(/transcribe|-translate)": "Sarvam AI, now /speech-to-text",
}
KINDS = (".html", ".js", ".mjs", ".ts", ".py")
SKIP = ("scripts/check-ai-models.py",)

files = subprocess.run(["git", "ls-files", "-z"], capture_output=True, text=True, check=True).stdout.split("\0")
files = [f for f in files if f.endswith(KINDS) and f not in SKIP]
bad = []
for f in files:
    try:
        text = open(f, encoding="utf-8").read()
    except (UnicodeDecodeError, FileNotFoundError):
        continue
    for pat, why in RETIRED.items():
        for m in re.finditer(pat, text):
            bad.append(f"{f}:{text.count(chr(10), 0, m.start()) + 1}  {m[0]}  ({why})")
if len(files) < 500:
    sys.exit(f"FAIL: only {len(files)} files read, so this check has not looked at the site")
if bad:
    print("\n".join(bad))
    sys.exit(f"FAIL: {len(bad)} uses of a retired AI model or address")
print(f"PASS: no retired AI model in {len(files)} files")
