"""Subjects for the Dataverse: which hashtags each entry carries, and the map.

A hashtag is given to an entry when its pattern is found in the entry's own
tags, name or description. The map's layout is settled once and kept in
data/dataverse-map.json, because the last digits of a long calculation can
differ between machines. It is worked out again when the entries change."""
import hashlib
import json
import math
import random
import re
from itertools import combinations

from .lib import ROOT, load, plain

# hashtag, group, pattern
VOCAB = [
    ("india", "places", r"\bindia|indian|\bnso\b"),
    ("southasia", "places", r"south.asia|bangladesh|nepal|pakistan|sri.lanka|bhutan|maldives|afghanistan"),
    ("census", "people", r"census"),
    ("surveys", "people", r"\bsurveys?\b|microdata|\bdhs\b|nfhs|plfs"),
    ("population", "people", r"population|demograph"),
    ("gender", "people", r"gender|\bwomen\b|femicide"),
    ("caste", "people", r"\bcaste|tribe|tribal"),
    ("children", "people", r"child|early.childhood"),
    ("migration", "people", r"migra|refugee|displace"),
    ("health", "human", r"\bhealth|disease|epidemi|vaccin|malaria|hiv|tubercul"),
    ("nutrition", "human", r"nutrition|food.security|hunger|stunt"),
    ("education", "human", r"educat|school|learning.outcome|pisa|teacher"),
    ("wellbeing", "human", r"well-?being|happiness|life.satisf|human.development"),
    ("poverty", "money", r"poverty|consumption"),
    ("inequality", "money", r"inequal|\bincome"),
    ("jobs", "money", r"employ|labou?r\b|wages|jobs"),
    ("prices", "money", r"inflation|\bcpi\b|prices|monetary"),
    ("trade", "money", r"\btrade|export|import data"),
    ("budgets", "money", r"budget|fiscal|public.finance|\baid\b"),
    ("growth", "money", r"\bgdp\b|macroecon|growth"),
    ("business", "money", r"enterprise|stocks|corporate|firm"),
    ("climate", "planet", r"climate|emission|carbon"),
    ("air", "planet", r"air.quality|pollution|\baqi"),
    ("water", "planet", r"\bwater"),
    ("farming", "planet", r"agricultur|crop|farm"),
    ("weather", "planet", r"weather|rainfall|meteorolog|disaster"),
    ("forests", "planet", r"forest|biodivers|ecolog"),
    ("elections", "state", r"election|electoral|\bvot"),
    ("parliament", "state", r"parliament|lok.sabha|legislat|sansad"),
    ("courts", "state", r"court|legal|\blaw\b|judgment"),
    ("conflict", "state", r"conflict|violence|crime|corrupt"),
    ("sdg", "state", r"\bsdg|sustainable.development"),
    ("evidence", "method", r"evidence|systematic.review|evaluat|\brct\b|trial"),
    ("papers", "method", r"\bpapers?\b|literature|citation|journal"),
    ("books", "method", r"\bbooks\b|librar|open.access"),
    ("mel", "method", r"\bmel\b|monitoring|m&e"),
    ("qualitative", "method", r"qualitative|interview|transcri"),
    ("fieldwork", "method", r"data.collection|field.data|\bodk|kobo|forms"),
    ("maps", "craft", r"\bmaps?\b|geospatial|boundar|shapefile|\bgis\b"),
    ("satellite", "craft", r"satellite|remote.sensing|imagery|nighttime|earth.obs"),
    ("charts", "craft", r"chart|visuali[sz]|dashboard"),
    ("pdf", "craft", r"\bpdf|\bocr\b|scanned|extraction"),
    ("spreadsheets", "craft", r"spreadsheet|excel|\bcsv\b"),
    ("databases", "craft", r"\bsql\b|database.server|postgres|duckdb|warehouse"),
    ("pipelines", "craft", r"pipeline|orchestrat|\betl\b|workflow|automat"),
    ("coding", "craft", r"python|developer|\bsdk\b|\bgit\b|github"),
    ("ai", "craft", r"\bai\b|\bllm|agent|language.model"),
    ("translation", "craft", r"translat"),
    ("scraping", "craft", r"scrap|web.content|browser")]

GROUPS = {"places": "Places", "people": "People", "human": "Health and learning", "money": "Money and work", "planet": "Climate and land", "state": "State and law", "method": "Research", "craft": "Tools of the trade"}

MAP = "data/dataverse-map.json"
SOFT_TYPES = ("tool", "mcp-server")
SOFT_CATEGORIES = ("Developer Infrastructure", "AI Research Tools", "Web & Communication")
DATA_TYPES = ("dataset", "api", "portal")


def entries():
    out = []
    for c in load("data/dataverse.json")["categories"]:
        for i in c["items"]:
            words = " | ".join(i["tags"]).replace("-", " ").lower() + " | " + i["name"].lower() + " | " + i["description"].lower()
            tags = [k for k, _, rx in VOCAB if re.search(rx, words)]
            soft = i["type"] in SOFT_TYPES or c["name"] in SOFT_CATEGORIES
            out.append(dict(id=i["id"], name=i["name"], about=plain(i["description"]), url=i["url"], source=i["source"],
                            tags=tags or (["coding"] if soft else ["evidence"]),
                            kind="tool" if soft else "data" if i["type"] in DATA_TYPES else "read", free=bool(i["free"])))
    return sorted(out, key=lambda x: (x["kind"] != "data", not {"india", "southasia"} & set(x["tags"]), x["name"].lower(), x["id"]))


def pairs(items):
    w = {}
    for e in items:
        for ab in combinations(sorted(set(e["tags"])), 2):
            w[ab] = w.get(ab, 0) + 1
    return w


def layout(n, shared):
    """Pull subjects that share entries together and push the rest apart."""
    group = {k: g for k, g, _ in VOCAB}
    keep = list(n)
    order = list(GROUPS)
    rnd = random.Random(4)
    pos = {}
    for k in keep:
        a = 2 * math.pi * order.index(group[k]) / len(order)
        pos[k] = [525 * math.cos(a) + rnd.uniform(-60, 60), 260 * math.sin(a) + rnd.uniform(-60, 60)]
    r = {k: 9 + 2.6 * math.sqrt(n[k]) for k in keep}
    w = {(a, b): v / math.sqrt(n[a] * n[b]) for (a, b), v in shared.items() if a in pos and b in pos}
    for it in range(1400):
        step = 9 * (1 - it / 1400) + .3
        force = {k: [0, 0] for k in keep}
        for a, b in combinations(keep, 2):
            dx, dy = pos[a][0] - pos[b][0], pos[a][1] - pos[b][1]
            d = math.hypot(dx, dy) or 1
            f = 31200 / d / d + max(0, r[a] + r[b] + 34 - d) * .6 - w.get((a, b), w.get((b, a), 0)) * d * .09
            for q, s in ((a, 1), (b, -1)):
                force[q][0] += s * f * dx / d
                force[q][1] += s * f * dy / d
        for k in keep:
            force[k][0] -= pos[k][0] * .012
            force[k][1] -= pos[k][1] * .034
            size = math.hypot(*force[k]) or 1
            q = min(size, step) / size
            pos[k][0] += force[k][0] * q
            pos[k][1] += force[k][1] * q
    x0 = min(pos[k][0] - r[k] - 30 for k in keep)
    y0 = min(pos[k][1] - r[k] - 8 for k in keep)
    x1 = max(pos[k][0] + r[k] + 30 for k in keep)
    y1 = max(pos[k][1] + r[k] + 24 for k in keep)
    nodes = [dict(tag=k, group=group[k], n=n[k], x=round(pos[k][0] - x0, 1), y=round(pos[k][1] - y0, 1), r=round(r[k], 1))
             for k in keep]
    top = set()
    for k in keep:
        near = sorted((ab for ab in w if k in ab and shared[ab] >= 2), key=lambda ab: (-w[ab], ab))
        top.update(near[:4])
    links = [[a, b, shared[a, b]] for a, b in sorted(top)]
    return dict(width=round(x1 - x0), height=round(y1 - y0), nodes=nodes, links=links)


def build():
    """Entries, the map, the companions of each hashtag, and the map file's text."""
    items = entries()
    count = {k: sum(k in e["tags"] for e in items) for k, _, _ in VOCAB}
    n = {k: v for k, v in count.items() if v >= 3}
    for e in items:  # a subject with one or two entries is not offered as a hashtag
        e["tags"] = [t for t in e["tags"] if t in n]
    shared = pairs(items)
    key = hashlib.sha256(json.dumps([sorted(n.items()), sorted(shared.items())]).encode()).hexdigest()[:12]
    path = ROOT / MAP
    old = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}
    graph = old if old.get("from") == key else dict({"from": key}, **layout(n, shared))
    near = {}
    for k in n:
        with_k = sorted(((b if a == k else a, v) for (a, b), v in shared.items() if k in (a, b) and v >= 2), key=lambda q: (-q[1], q[0]))
        near[k] = [t for t, _ in with_k[:8]]
    return items, graph, near, json.dumps(graph, ensure_ascii=False, separators=(",", ":")) + "\n"
