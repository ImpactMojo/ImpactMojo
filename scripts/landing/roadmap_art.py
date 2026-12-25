"""The Sargam icon of each plan on roadmap.html, keyed as in data/roadmap.json."""
from sargam import tile

P = {k: tile(i, t) for k, (i, t) in {
    "team": ("Insights", "blue"), "video": ("Monitor_play", "blue"), "decks": ("Layers", "blue"),
    "case": ("Map", "blue"), "people": ("User_alt_4", "blue"),
    "listen": ("Actions", "violet"), "lang": ("Text", "violet"), "scan": ("AI_scan", "violet"),
    "mic": ("Mic", "violet"), "ask": ("Help", "violet"), "eval": ("Release_notes", "violet"),
    "cohort": ("Flow_tree", "slate"), "sand": ("Table", "slate"), "grant": ("Assignment", "slate"),
}.items()}
