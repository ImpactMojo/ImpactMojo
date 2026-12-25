"""The drawings for By the numbers. Each one is worked out from its figure.

Every function takes the numbers a card has computed and returns
dict(svg=..., alt=..., key=...): the drawing on a 600 by 420 field, the words a
screen reader gets, and the line that says what one unit of the drawing stands
for. Colours are classes that the page's stylesheet fills for each ground:

    a  the counted part      b  the rest       c  a third tone
    k  dark detail           w  light detail   t  words

An element with class u arrives in turn, in the order of its --i.
"""
import html
import math
import random
import re

W, H = 600, 420
E = html.escape


def n1(v):
    s = f"{v:.1f}"
    return s[:-2] if s.endswith(".0") else s


def svg(body, alt, key=""):
    if re.search(r"[\d ][a-zA-Z ]?--|nan", body):
        raise SystemExit(f"FAIL - a bad number in the drawing: {alt}")
    return dict(svg=f'<svg viewBox="0 0 {W} {H}" role="img" aria-label="{E(alt)}">{body}</svg>', alt=alt, key=key)


def path(d, cls, i=None, extra=""):
    u = f' style="--i:{i}"' if i is not None else ""
    return f'<path class="{cls}{" u" if i is not None else ""}"{u}{extra} d="{d}"/>'


def text(x, y, s, anchor="middle", size=24, cls="t"):
    a = "" if anchor == "start" else f' text-anchor="{anchor}"'
    return f'<text class="{cls}" x="{n1(x)}" y="{n1(y)}"{a} font-size="{size}">{E(s)}</text>'


def rect(x, y, w, h):
    return f"M{n1(x)} {n1(y)}h{n1(w)}v{n1(h)}h-{n1(w)}z"


def rrect(x, y, w, h, r):
    r = min(r, w / 2, h / 2)
    return (f"M{n1(x + r)} {n1(y)}h{n1(w - 2 * r)}a{n1(r)} {n1(r)} 0 0 1 {n1(r)} {n1(r)}v{n1(h - 2 * r)}a{n1(r)} {n1(r)} 0 0 1-{n1(r)} {n1(r)}"
            f"h-{n1(w - 2 * r)}a{n1(r)} {n1(r)} 0 0 1-{n1(r)}-{n1(r)}v-{n1(h - 2 * r)}a{n1(r)} {n1(r)} 0 0 1 {n1(r)}-{n1(r)}z")


def disc(cx, cy, r):
    return f"M{n1(cx - r)} {n1(cy)}a{n1(r)} {n1(r)} 0 1 0 {n1(2 * r)} 0a{n1(r)} {n1(r)} 0 1 0-{n1(2 * r)} 0z"


def split(units, cls, start=0, parts=10):
    """Draw many unit paths as a few elements, so a hundred units arrive in ten steps."""
    if not units:
        return ""
    size = max(1, math.ceil(len(units) / parts))
    return "".join(path("".join(units[j:j + size]), cls, start + j // size) for j in range(0, len(units), size))


def stamp(name, spots, cls, start=0, parts=10):
    """Repeat one unit shape at many places. The shape is written once and reused."""
    if not spots:
        return ""
    size = max(1, math.ceil(len(spots) / parts))
    use = lambda p: f'<use href="#{name}" x="{n1(p[0])}" y="{n1(p[1])}"/>'
    return "".join(f'<g class="{cls} u" style="--i:{start + j // size}">{"".join(use(p) for p in spots[j:j + size])}</g>' for j in range(0, len(spots), size))


def shape(name, unit):
    return f'<defs><path id="{name}" d="{unit}"/></defs>'


def grid(n, cols, x0, y0, dx, dy, down=False, rows=None):
    """Cell corners, filled along rows, or down columns when down is set."""
    if down:
        return [(x0 + (i // rows) * dx, y0 + (i % rows) * dy) for i in range(n)]
    return [(x0 + (i % cols) * dx, y0 + (i // cols) * dy) for i in range(n)]


def woman(x, y, s=1.0):
    p = lambda v: n1(v * s)
    return disc(x + 12 * s, y + 7 * s, 6.5 * s) + f"M{n1(x + 12 * s)} {n1(y + 14 * s)}c{p(5)} 0 {p(7)} {p(4)} {p(8)} {p(10)}l{p(3)} {p(22)}h-{p(22)}l{p(3)}-{p(22)}c{p(1)}-{p(6)} {p(3)}-{p(10)} {p(8)}-{p(10)}z" + rect(x + 7 * s, y + 46 * s, 3.6 * s, 9 * s) + rect(x + 13.4 * s, y + 46 * s, 3.6 * s, 9 * s)


def man(x, y, s=1.0):
    return disc(x + 12 * s, y + 7 * s, 6.5 * s) + rrect(x + 3.5 * s, y + 15 * s, 17 * s, 22 * s, 5 * s) + rect(x + 5.5 * s, y + 34 * s, 5.8 * s, 21 * s) + rect(x + 12.7 * s, y + 34 * s, 5.8 * s, 21 * s)


# ------------------------------------------------------------ learning

def shut_steps(last_open, grades):
    """A stair of school grades. The steps after the last open grade are barred."""
    out, w = "", 540 / grades
    for g in range(1, grades + 1):
        x, h = 30 + (g - 1) * w, 40 + g * 22
        is_open = g <= last_open
        out += path(rect(x, 400 - h, w - 4, h), "a" if is_open else "b", g - 1)
        out += text(x + (w - 4) / 2, 392, str(g), size=22, cls="t on" if is_open else "t off")
    x = 30 + last_open * w
    girls = "".join(woman(30 + g * w + 8, 400 - (40 + (g + 1) * 22) - 57, 1.0) for g in range(last_open))
    out += path(girls, "c", last_open)
    bar = "".join(rrect(x + 2, 76 + j * 34, 600 - x - 36, 13, 4) for j in range(2)) + rect(x + 6, 62, 10, 400 - 62 - 40 - (last_open + 1) * 22) + rect(574 - 12, 62, 10, 34)
    out += path(bar, "w", last_open + 2)
    return svg(out, f"A stair of {grades} school grades. Girls stand on the first {last_open} steps, and the {grades - last_open} above are barred.",
               f"One step is one school grade. Girls may study to grade {last_open}.")


def desks(pct, per):
    """Ten desks. Children sit at some and the rest are empty."""
    total, empty = 100 // per, round(pct / per)
    out, k = "", 0
    for i in range(total):
        x, y = 22 + (i % 5) * 114, 60 + (i // 5) * 180
        gone = i >= total - empty
        if not gone:
            out += path(disc(x + 50, y + 18, 17) + rrect(x + 26, y + 38, 48, 56, 18), "c", i)
        out += path(rrect(x, y + 80, 100, 14, 4) + rect(x + 8, y + 94, 9, 52) + rect(x + 83, y + 94, 9, 52), "a" if gone else "b", i)
        if gone:
            out += path(f"M{x + 26} {y + 74}v-28a24 24 0 0 1 48 0v28", "la", i)
    return svg(out, f"{total} school desks. {empty} of them are empty.", f"One desk stands for {per} children in every 100.")


def half_books(pct):
    """Ten open books of ten lines. A blank line is a child who cannot read the page."""
    blank = round(pct)
    out, no = "", 0
    for b in range(10):
        x, y = 12 + (b % 5) * 118, 40 + (b // 5) * 182
        out += path(f"M{x + 52} {y + 12}c-14-12-34-12-52-8v132c18-4 38-4 52 8c14-12 34-12 52-8v-132c-18-4-38-4-52 8z", "w", b)
        lines, faint = "", ""
        for j in range(10):
            lx, ly = x + (8 if j < 5 else 60), y + 28 + (j % 5) * 21
            if no < 100 - blank:
                lines += rect(lx, ly, 36, 8)
            else:
                faint += rect(lx, ly, 36, 8)
            no += 1
        out += (path(lines, "k", b) if lines else "") + (path(faint, "f", b) if faint else "")
    return svg(out, f"Ten open books with 100 lines. {blank} of the lines are blank.", "One line is one child in 100. A blank line is a child who cannot read a simple text at the end of primary age.")


def caps(women, men):
    def cap(x, y, cls, i):
        return (path(f"M{x} {y}l42-17l42 17l-42 17z", cls, i) + path(f"M{x + 18} {y + 11}v20c10 12 38 12 48 0v-20l-24 10z", cls, i)
                + path(f"M{x + 76} {y + 2}v32h4v-31z", cls, i))
    out = text(20, 62, "Women", "start") + text(20, 262, "Men", "start")
    out += "".join(cap(14 + i * 82, 118, "a", i) for i in range(women)) + "".join(cap(14 + i * 82, 318, "b", i) for i in range(men))
    return svg(out, f"{women} graduation caps for women above {men} for men.", f"{women} to {men} is the ratio of women's enrolment rate to men's.")


def phone(now, was):
    out = path(rrect(16, 92, 568, 236, 30), "k") + path(rect(46, 110, 508, 200), "b")
    step = 508 * now / 100 / 8
    out += "".join(path(rect(46 + i * step, 110, step + 1.4, 200), "a", i) for i in range(8))
    x = 46 + 508 * was / 100
    out += path(rect(x - 2, 78, 4, 264), "w") + text(x, 62, f"{was:.0f}% in 2019-21") + text(46 + 508 * now / 100, 378, f"{now:.0f}% in 2023-24")
    return svg(out, f"A phone screen lit to {now:.0f}% of its width, with a mark at {was:.0f}%.", "The width of the screen is all women aged 15 to 49.")


# ------------------------------------------------------------ health

def crowd(total, hot, cols, scale, who=woman, key="", alt=""):
    rows = math.ceil(total / cols)
    dx, dy = 560 / cols, 400 / rows
    cells = grid(total, cols, 20 + (dx - 24 * scale) / 2, 10 + (dy - 56 * scale) / 2, dx, dy)
    at = total // 2 + cols // 2 if hot == 1 else 0
    on = {at} if hot == 1 else set(range(hot))
    name, unit = f"btn-crowd-{total}", who(0, 0, scale)
    out = shape(name, unit) + stamp(name, [c for i, c in enumerate(cells) if i not in on], "b")
    out += stamp(name, [c for i, c in enumerate(cells) if i in on], "a", 10)
    return svg(out, alt, key)


def blister(pct):
    """A strip of 100 tablets."""
    out = path(rrect(14, 14, 572, 392, 22), "c")
    cells = grid(100, 10, 14 + 28.6, 14 + 19.6, 57.2, 39.2)
    n = round(pct)
    pill = rrect(-19, -11, 38, 22, 11)
    out += shape("btn-pill", pill) + stamp("btn-pill", cells[n:], "f") + stamp("btn-pill", cells[:n], "a", 1)
    return svg(out, f"A strip of 100 tablets. {n} of them are coloured.", "One tablet is 1 in every 100 spent on health. The coloured ones were paid for by patients at the time.")


def heights(was, now, per, y0, y1):
    """Two rows of children against a wall, the stunted ones shorter."""
    total = 100 // per
    out = ""
    for r, (v, label) in enumerate(((was, y0), (now, y1))):
        base, short = 196 + r * 206, round(v / per)
        out += path(rect(16, base, 568, 5), "k") + path(rect(16, base - 118, 568, 3), "f")
        out += text(18, base - 134, f"{label}: {v:.0f} in 100", "start")
        for i in range(total):
            x, hot = 18 + i * 28.4, i < short
            s = 1.55 if hot else 2.05
            out += path(disc(x + 12, base - 56 * s + 9 * s, 8.6) + rrect(x + 3, base - 56 * s + 17 * s, 18, 39 * s, 7), "a" if hot else "b", i // 2 + r * 5)
    return svg(out, f"Two rows of {total} children. In {y0}, {round(was / per)} are short for their age, and in {y1}, {round(now / per)} are.",
               f"One child in the picture is {per} in every 100 under five.")


def bangles(was, now, y0, y1):
    out = ""
    for r, (v, label) in enumerate(((was, y0), (now, y1))):
        y, n = 112 + r * 200, round(v)
        out += text(20, y - 58, f"{label}: {n} in 100", "start") + path(rrect(6, y - 22, 588, 76, 34), "w")
        ring = lambda i: f"M{n1(26 + i * 5.45)} {y - 34}c-7 30-7 70 0 100"
        out += "".join(path("".join(ring(i) for i in range(j, min(j + 10, 100)) if i < n), "la thin", j // 10) for j in range(0, n, 10))
        out += "".join(path("".join(ring(i) for i in range(max(j, n), min(j + 10, 100))), "lb thin", j // 10) for j in range(n - n % 10, 100, 10))
    return svg(out, f"Two arms wearing 100 bangles each. {round(was)} are coloured on the first and {round(now)} on the second.", "One bangle is 1 in every 100 women aged 20 to 24.")


def hospitals(a, b):
    out = ""
    for k, (v, name) in enumerate(((a, "Private"), (b, "Public"))):
        x, n = 20 + k * 296, round(v)
        out += path(rrect(x, 64, 264, 346, 6), "k") + path(rect(x + 112, 10, 40, 54), "k") + path(rect(x + 127, 18, 10, 38) + rect(x + 113, 32, 38, 10), "w")
        cells = grid(100, 10, x + 16, 84, 23.6, 27)
        win = lambda c: rect(c[0], c[1], 17, 19)
        out += split([win(c) for c in cells[n:]], "b") + split([win(c) for c in cells[:n]], "a", 1)
        out += text(x + 132, 392, name, cls="t onk", size=25)
    return svg(out, f"Two hospitals with 100 windows each. {round(a)} are lit in the private one and {round(b)} in the public one.", "One lit window is 1 birth in 100 by caesarean section.")


def palms(was, now, y0, y1):
    out = path("M0 420c60-46 180-60 300-60s240 14 300 60z", "c")
    for k, (v, y) in enumerate(((was, y0), (now, y1))):
        x, h = 160 + k * 270, 300 * v / now
        top = 366 - h
        out += path(f"M{x - 9} 372c4-{n1(h * .4)} 6-{n1(h * .7)} 2-{n1(h)}h12c4 {n1(h * .3)} 4 {n1(h * .6)} 8 {n1(h)}z", "k", k * 3)
        leaf = "".join(f"M{x + 1} {n1(top + 6)}q{dx * .5:.0f} {dy - 34} {dx} {dy}q{-dx * .4:.0f}-14 {-dx} {-dy}z" for dx, dy in ((74, 26), (-74, 26), (58, -10), (-58, -10), (34, 48), (-34, 48)))
        out += path(leaf, "a" if k else "b", k * 3 + 1)
        out += text(x + 32, 344, f"{v:.0f}", "start", 34) + text(x, 412, str(y), cls="t onc")
    return svg(out, f"Two palms. The second is {now / was:.1f} times as tall as the first.", "Each palm is as tall as the number of years a newborn could expect to live.")


# ------------------------------------------------------------ work

def threads(rows):
    """One reel of thread for each country, unwound as far as its rate."""
    out, dy = "", 400 / len(rows)
    top = max(v for _, v in rows)
    for i, (name, v) in enumerate(rows):
        y = 12 + i * dy
        ln = 330 * v / top
        out += path(rrect(168, y + 6, 12, dy - 14, 3) + rrect(206, y + 6, 12, dy - 14, 3) + rect(180, y + 11, 26, dy - 24), "c")
        out += path(f"M206 {n1(y + dy - 16)}" + "".join(f"q{n1(ln / 16)} {-9 if j % 2 else 9} {n1(ln / 8)} 0" for j in range(8)), "la thick", i)
        out += text(158, y + dy * .62, name, "end", 21) + text(214 + ln, y + dy * .62 + 3, f"{v:.0f}%", "start", 22)
    return svg(out, "Reels of thread unwound to different lengths. " + ", ".join(f"{k} {v:.0f}%" for k, v in rows) + ".", "The thread is as long as the share of women aged 15 and over who work or look for work.")


def clocks(a, b, la, lb):
    out = ""
    for k, (v, name) in enumerate(((a, la), (b, lb))):
        cx, cy, r = 150 + k * 300, 172, 138
        ang = 2 * math.pi * v / 24
        out += path(disc(cx, cy, r), "w")
        steps = 6
        for j in range(steps):
            p, q = ang * j / steps, ang * (j + 1) / steps
            f = lambda t: (n1(cx + (r - 12) * math.sin(t)), n1(cy - (r - 12) * math.cos(t)))
            out += path(f"M{cx} {cy}L{f(p)[0]} {f(p)[1]}A{r - 12} {r - 12} 0 0 1 {f(q)[0]} {f(q)[1]}z", "a", j + k * 6)
        ticks = "".join(f"M{n1(cx + (r - 3) * math.sin(t))} {n1(cy - (r - 3) * math.cos(t))}L{n1(cx + (r - (16 if h % 6 == 0 else 9)) * math.sin(t))} {n1(cy - (r - (16 if h % 6 == 0 else 9)) * math.cos(t))}"
                        for h in range(24) for t in (2 * math.pi * h / 24,))
        out += path(ticks, "lk") + path(disc(cx, cy, 7), "k")
        out += text(cx, 360, name, size=28) + text(cx, 398, f"{v:.1f} hours", size=26)
    return svg(out, f"Two 24-hour clock faces. {a:.1f} hours are shaded for {la.lower()} and {b:.1f} for {lb.lower()}.", "Each face is a full day of 24 hours.")


def two_blocks(a, b, la, lb, per):
    """Two blocks of people side by side."""
    out, n = "", 100 // per
    for k, (v, name, who) in enumerate(((a, la, woman), (b, lb, man))):
        cells = grid(n, 10, 14 + k * 300, 62, 27.4, 70)
        hot = round(v / per)
        out += text(14 + k * 300, 36, name, "start", 28)
        unit = f"btn-person-{k}"
        out += shape(unit, who(0, 0, 1.1)) + stamp(unit, cells[hot:], "b", k * 4) + stamp(unit, cells[:hot], "a", k * 4 + 1, 5)
    return svg(out, f"{n} women, {round(a / per)} of them coloured, beside {n} men, {round(b / per)} of them coloured.", f"One person in the picture is {per} in every 100.")


def tallies(v, total):
    """Days marked in fives, as on a wall."""
    done, todo = [], []
    for g in range(total // 5):
        x, y = 16 + (g % 5) * 117, 16 + (g // 5) * 102
        for j in range(5):
            i = g * 5 + j
            d = f"M{x + 12 + j * 21} {y + 4}l-4 72" if j < 4 else f"M{x - 2} {y + 66}l98-50"
            (done if i < round(v) else todo).append(d)
    return svg(split(todo, "lb thick") + split(done, "la thick", 1),
               f"{total} tally marks. {round(v)} are coloured.", "One mark is one day of work. A bundle is five.")


def roads(men, women):
    out = ""
    for k, (v, name) in enumerate(((men, "Men"), (women, "Women"))):
        y, ln = 120 + k * 190, 568 * v / 100
        out += path(rect(16, y, 568, 62), "f") + "".join(path(rect(16 + ln * j / 8, y, ln / 8 + 1.4, 62), "k", j + k * 4) for j in range(8))
        out += path("".join(rect(34 + j * 44, y + 28, 24, 6) for j in range(int((ln - 24) // 44))), "w", 8 + k * 4)
        x = 16 + ln
        if k == 0:
            out += path(rrect(x - 104, y - 46, 100, 58, 9), "a", 9) + path("".join(rect(x - 94 + j * 23, y - 36, 17, 18) for j in range(4)), "w", 9) + path(disc(x - 80, y + 12, 11) + disc(x - 28, y + 12, 11), "w", 9)
        else:
            out += path(woman(x - 46, y - 48, 1.35), "a", 12)
        out += text(16, y - 14, f"{name}, {v:.0f}%", "start", 27)
    return svg(out, f"Two roads. The one for men runs {men:.0f}% of the way across and the one for women {women:.0f}%.", "The full width is every worker aged 15 and over. The road is the share who travel to work.")


# ------------------------------------------------------------ money

def stacks(items, per, unit="₹"):
    """Coin stacks, one coin for each `per`."""
    out, w = "", 600 / len(items)
    most = max(v for _, v in items) / per
    ch = min(26, 330 / most)
    for k, (name, v) in enumerate(items):
        cx, n = w * (k + .5), v / per
        whole = max(1, round(n))
        for i in range(whole):
            y = 366 - (i + 1) * ch
            out += path(f"M{n1(cx - 78)} {n1(y)}v{n1(ch * .72)}a78 13 0 0 0 156 0v-{n1(ch * .72)}z", "c", i // 2) + path(f"M{n1(cx - 78)} {n1(y)}a78 13 0 1 0 156 0a78 13 0 1 0-156 0z", "a", i // 2)
        out += text(cx, 414, name, size=26) + text(cx, 366 - whole * ch - 24, f"{unit}{v:,.0f}", size=32)
    return svg(out, "Coin stacks. " + ", ".join(f"{k} {unit}{v:,.0f}" for k, v in items) + ".", f"One coin is about {unit}{per:g}.")


def coin_slice(pct, mark):
    cx, cy, r = 300, 212, 196
    ang, steps, out = 2 * math.pi * pct / 100, 10, path(disc(cx, cy, r + 10), "k") + path(disc(cx, cy, r), "w")
    f = lambda t: f"{n1(cx + r * math.sin(t))} {n1(cy - r * math.cos(t))}"
    for j in range(steps):
        out += path(f"M{cx} {cy}L{f(ang * j / steps)}A{r} {r} 0 0 1 {f(ang * (j + 1) / steps)}z", "a", j)
    out += path("".join(f"M{n1(cx + (r - 6) * math.sin(t))} {n1(cy - (r - 6) * math.cos(t))}L{n1(cx + (r - 20) * math.sin(t))} {n1(cy - (r - 20) * math.cos(t))}" for i in range(60) for t in (2 * math.pi * i / 60,)), "lk hair")
    out += path(disc(cx, cy, 74), "k") + text(cx, cy + 22, mark, size=62, cls="t onk")
    return svg(out, f"A coin with {pct:.0f}% of its face shaded.", "The whole coin is the revenue the government collected in the year.")


def loaf(share, was, now):
    """A loaf in thirty slices. The slices money no longer buys are outlined."""
    n = 30
    keep = round(n * share)
    out = path(rrect(10, 330, 580, 18, 6), "k")
    for i in range(n):
        x = 22 + i * 18.2
        d = f"M{n1(x)} 330v-118c-14-20-8-62 9-72c17 10 23 52 9 72v118z"
        out += path(d, "a" if i < keep else "lb thinline", i // 3)
    out += text(22 + keep * 9.1, 392, now, size=26) + text(22 + (keep + n) * 9.1, 104, was, size=26)
    return svg(out, f"A loaf cut in {n} slices. {keep} remain and {n - keep} are only outlined.", "The whole loaf is what 100 rupees bought a year before.")


def scales(a, b, la, lb):
    tilt = max(-1, min(1, (a - b) / 50)) * 40
    out = path(rect(294, 60, 12, 316) + rrect(200, 374, 200, 20, 8) + disc(300, 54, 16), "k")
    out += path(f"M80 {n1(100 + tilt)}L300 90L520 {n1(100 - tilt)}l0 10L300 102L80 {n1(110 + tilt)}z", "k")
    for x, v, t, cls in ((80, a, tilt, "a"), (520, b, -tilt, "c")):
        y = 262 + t
        out += path(f"M{x} {n1(104 + t)}L{x - 66} {n1(y)}M{x} {n1(104 + t)}L{x + 66} {n1(y)}", "lk")
        s = 104 * math.sqrt(v / 100)
        out += path(rrect(x - s / 2, y - s, s, s, 6), cls, 1 if cls == "a" else 3)
        out += path(f"M{x - 78} {n1(y)}h156c-10 34-40 44-78 44s-68-10-78-44z", "k")
        out += text(x, y - s / 2 + 10, f"{v:.0f}", size=36, cls="t on" if cls == "a" else "t onc")
    out += text(80, 356, la, size=24) + text(520, 356, lb, size=24)
    return svg(out, f"A pair of scales. {la}, {a:.0f}, balances {lb.lower()}, {b:.0f}.", "The country's yearly income is set at 100.")


def cards_held(a, b, la, lb, per):
    out, n = "", 100 // per
    for k, (v, name) in enumerate(((a, la), (b, lb))):
        cells = grid(n, 5, 14 + k * 300, 58, 55.6, 35.6)
        hot = round(v / per)
        card = lambda c: rrect(c[0], c[1], 49, 29, 5)
        out += text(14 + k * 300, 36, f"{name}, {v:.0f}%", "start", 27)
        one = card((0, 0))
        out += (shape("btn-card", one) if not k else "") + stamp("btn-card", cells[hot:], "b", k * 3) + stamp("btn-card", cells[:hot], "a", k * 3 + 1, 5)
        out += path("".join(rect(c[0], c[1] + 6, 49, 6) for c in cells[:hot]), "k", k * 3 + 4)
    return svg(out, f"Two sets of {n} bank cards. {round(a / per)} are coloured for {la.lower()} and {round(b / per)} for {lb.lower()}.", f"One card is {per} in every 100 adults.")


def reservoir(series, lowest, labels):
    """The reserves as the level of water in a tank, month by month."""
    top, n = max(series), len(series)
    X = lambda i: 14 + 572 * i / (n - 1)
    Y = lambda v: 372 - 320 * v / top
    pts = "L".join(f"{n1(X(i))} {n1(Y(v))}" for i, v in enumerate(series))
    out = path(rect(8, 24, 6, 354) + rect(586, 24, 6, 354) + rect(8, 372, 584, 6), "k")
    out += path(f"M14 372L{pts}L586 372z", "a", 0)
    x, y = X(lowest), Y(series[lowest])
    out += path(rect(x - 1.5, y - 120, 3, 114) + disc(x, y, 8), "w", 4) + text(x, y - 132, labels[1], size=26)
    out += text(14, 410, labels[0], "start") + text(586, 410, labels[2], "end")
    return svg(out, f"Water in a tank falls to a low point in {labels[1]} and then rises.", "The height of the water is the reserves each month.")


def notes_up(items):
    """Bundles of notes, one column for each year."""
    out, w = "", 584 / len(items)
    top = max(v for _, v in items)
    for k, (name, v) in enumerate(items):
        x, h = 8 + k * w, 300 * v / top
        m = max(2, round(h / 15))
        out += "".join(path(rrect(x + 5 + (3 if j % 2 else 0), 366 - (j + 1) * h / m, w - 14, h / m - 3, 3), "a" if k == len(items) - 1 else "b", k + j // 4) for j in range(m))
        out += text(x + w / 2, 400, name, size=20) + text(x + w / 2, 352 - h, f"{v / 1000:.0f}", size=26)
    return svg(out, "Bundles of notes for each year. " + ", ".join(f"{k} {v:,.0f} crore" for k, v in items) + ".", "Figures above the bundles are thousand crore rupees.")


# ------------------------------------------------------------ weather, water, air

def flood(one_in):
    out, w = "", 600 / one_in
    for i in range(one_in):
        x = i * w + 8
        out += path(f"M{n1(x)} 190l{n1(w / 2 - 8)}-54l{n1(w / 2 - 8)} 54z", "k" if i != 3 else "a", i) + path(rect(x + 7, 190, w - 30, 120), "c" if i != 3 else "a", i)
        out += path(rect(x + w / 2 - 20, 250, 22, 60), "k", i)
    x = 3 * w
    out += path(rect(0, 310, 600, 110), "b")
    out += path(f"M{n1(x)} 420V232q{n1(w / 8)}-12 {n1(w / 4)} 0t{n1(w / 4)} 0t{n1(w / 4)} 0t{n1(w / 4)} 0V420z", "w", 9)
    return svg(out, f"{one_in} houses in a row. One stands in water to its windows.", f"One house is one in every {one_in} people in the country.")


def hot_year(now, was):
    """A year of 365 days in twelve rows, filled with days above the line."""
    days = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
    cells = [(20 + d * 18.7, 20 + m * 34.5) for m, k in enumerate(days) for d in range(k)]
    order = sorted(range(365), key=lambda i: abs(i - 180))  # drawn from the middle of the year outward
    a, b = round(was), round(now)
    dot = lambda i: f"M{n1(cells[i][0])} {n1(cells[i][1])}h0"
    out = split([dot(i) for i in order[b:]], "db") + split([dot(i) for i in order[:a]], "dc", 2, 4) + split([dot(i) for i in order[a:b]], "da", 5)
    return svg(out, f"365 dots, one for each day. {a} are one colour and {b - a} more are another.",
               f"One dot is one day. {a} dots are the yearly average for 1951 to 1980 and the {b - a} beside them are the days added since. The dots do not show which dates were hot.")


def pots(items):
    """Water pots whose size follows the figure."""
    out, x = "", 0
    top = max(v for _, v in items)
    sizes = [math.sqrt(v / top) for _, v in items]
    room = 560 / sum(s + .16 for s in sizes)
    k = min(room, 250)
    x = (600 - k * sum(s + .16 for s in sizes)) / 2
    for i, ((name, v), s) in enumerate(zip(items, sizes)):
        d = k * s
        cx, base = x + d / 2 + k * .08, 352
        out += path(f"M{n1(cx - d * .2)} {n1(base - d)}h{n1(d * .4)}l-{n1(d * .06)} {n1(d * .16)}c{n1(d * .3)} {n1(d * .1)} {n1(d * .36)} {n1(d * .5)} {n1(d * .12)} {n1(d * .84)}h-{n1(d * .52)}c-{n1(d * .24)}-{n1(d * .34)}-{n1(d * .18)}-{n1(d * .74)} {n1(d * .12)}-{n1(d * .84)}z", "a" if i == len(items) - 1 else "b", i * 2)
        out += text(cx, base + 34, str(name), size=23) + text(cx, base - d - 14, f"{v:,.0f}", size=24)
        x += d + k * .16
    return svg(out, "Water pots that get smaller. " + ", ".join(f"{k} {v:,.0f}" for k, v in items) + ".", "The area of each pot follows the cubic metres of renewable fresh water for each person.")


def glasses(one_in):
    out, w = "", 600 / one_in
    for i in range(one_in):
        x, hot = i * w + 12, i == 0
        g = w - 24
        out += path(f"M{n1(x + g / 2 - 26)} 70h52v18h-18v24h-16v-24h-18zM{n1(x + g / 2 - 5)} 46h10v24h-10z", "k", i)
        out += path(f"M{n1(x)} 196h{n1(g)}l-8 186h-{n1(g - 16)}z", "f", i)
        if hot:
            out += path(f"M{n1(x + 2)} 220h{n1(g - 4)}l-7 158h-{n1(g - 18)}z", "a", 7) + path(rect(x + g / 2 - 3, 112, 6, 108), "a", 7)
        else:
            out += path(disc(x + g / 2, 366, 4) + disc(x + g / 2 + 12, 352, 3) + disc(x + g / 2 - 11, 346, 3), "k", i)
    return svg(out, f"{one_in} taps and {one_in} glasses. One glass is full of clean water.", f"One glass is one person in {one_in}.")


def jars(a, b, la, lb):
    rnd = random.Random(7)
    out = ""
    for k, (v, name) in enumerate(((a, la), (b, lb))):
        x, n = 24 + k * 296, round(v)
        out += path(rrect(x + 20, 14, 216, 34, 8), "k") + path(rrect(x, 44, 256, 312, 34), "w")
        spots, tries = [], 0
        while len(spots) < n:
            p = (x + 22 + rnd.random() * 212, 68 + rnd.random() * 264)
            tries += 1
            if all((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 > (23 if tries < 4000 else 15) ** 2 for q in spots):
                spots.append(p)
        out += split([disc(px, py, 8.5) for px, py in spots], "a", k)
        out += text(x + 128, 396, name, size=26)
    return svg(out, f"Two jars of air. {round(a)} specks float in the first and {round(b)} in the second.", "One speck is one microgram of fine dust in a cubic metre of air.")


def forest(pct):
    rnd = random.Random(3)
    out = path("M0 420V150C80 70 170 60 250 140S430 220 600 90V420z", "c") + path("M0 420V270C120 200 220 220 330 270S520 300 600 240V420z", "w")
    spots = []
    for r in range(5):
        for i in range(20):
            x = 16 + i * 29.6 + (r % 2) * 12
            ridge = 150 + 40 * math.sin(i / 19 * math.pi * 1.6 + 1.4)
            spots.append((x, ridge + r * (404 - ridge) / 4.3))
    n = round(pct)
    gone = set(rnd.sample(range(100), 100 - n))
    tree = lambda x, y: f"M{n1(x)} {n1(y - 42)}l12 20h-6l9 16h-30l9-16h-6z" + rect(x - 2, y - 7, 4, 9)
    stump = lambda x, y: rrect(x - 7, y - 5, 14, 6, 2)
    out += split([tree(*spots[i]) for i in range(100) if i not in gone], "a") + split([stump(*spots[i]) for i in sorted(gone)], "k", 2)
    return svg(out, f"A hillside with room for 100 trees. {n} are standing and {100 - n} places are open ground.", "One tree is 1% of the land.")


def panels(pct):
    """A field of 100 solar panels."""
    out = path(disc(514, 62, 38), "a", 9)
    out += path("".join(f"M{n1(514 + 50 * math.cos(t))} {n1(62 + 50 * math.sin(t))}L{n1(514 + 64 * math.cos(t))} {n1(62 + 64 * math.sin(t))}" for j in range(12) for t in (j * math.pi / 6,)), "la", 9)
    off, on, part = [], [], ""
    for i in range(100):
        c, r = i % 10, i // 10
        c, r = i // 5, i % 5
        s = .62 + r * .095
        x, y = 300 + (c - 10) * 29.5 * s * 1.0 + 6, 150 + r * 54
        w, h = 25 * s, 40 * s
        p = lambda f=1.0: f"M{n1(x)} {n1(y)}h{n1(w * f)}l-{n1(5 * s)} {n1(h)}h-{n1(w * f)}z"
        off.append(p())
        if i + 1 <= pct:
            on.append(p())
        elif i < pct:
            on.append(p(pct - i))
    out += split(off, "b") + "".join(path(d, "a", 6 + j) for j, d in enumerate(on))
    return svg(out, f"A field of 100 solar panels. {pct:.1f} of them are lit.", "One panel is 1% of the renewable power India could build.")


def leaf(v, was=None):
    out = "".join(path(rect(0, 400 - 380 * v * (j + 1) / 8, 600, 380 * v / 8 + 1.4), "a", j) for j in range(8))
    d = "M300 20C470 90 480 270 300 400C120 270 130 90 300 20z"
    return svg(f'<clipPath id="btn-leaf"><path d="{d}"/></clipPath><g clip-path="url(#btn-leaf)">{path(rect(0, 0, 600, 420), "b")}{out}'
               f'{path("M300 40V400M300 330l-90-70M300 330l90-70M300 240l-100-76M300 240l100-76M300 160l-62-48M300 160l62-48", "lw")}</g>'
               + text(470, 400 - 380 * v + 8, f"{v:.3f}", "start", 28) + text(470, 34, "1.000", "start", 24),
               f"A leaf filled to {100 * v:.0f}% of its height.", "A full leaf would be the top score of 1.")


# ------------------------------------------------------------ moving

def banknote(pct, label):
    out = path(rrect(8, 90, 584, 244, 14), "w")
    w = 584 * pct / 100
    out += f'<clipPath id="btn-note"><path d="{rrect(8, 90, 584, 244, 14)}"/></clipPath><g clip-path="url(#btn-note)">' + "".join(path(rect(8 + w * j / 8, 90, w / 8 + 1.4, 244), "a", j) for j in range(8)) + "</g>"
    out += path("M8 206" + "".join("q18-40 36 0t36 0" for _ in range(8)) , "lk hair")
    out += path(disc(446, 212, 62), "k") + path("M412 236l22-38l14 22l10-14l24 30z", "w")
    out += path(rrect(24, 106, 552, 212, 8), "lk hair")
    out += text(8, 66, label, "start", 27)
    return svg(out, f"A banknote with {pct:.0f}% of its length coloured.", "The whole note is everything the country produced in a year.")


def queue(n, per):
    """A line of travellers with bags, walking to an aircraft."""
    out = path("M392 74l118-10c34-2 60 4 72 16c-10 12-34 16-60 16h-126zM520 66l22-46h22l-10 50zM450 92l-50 44h26l70-46z", "a", 9)
    cols, unit = 15, []
    for i in range(n):
        r, c = i // cols, i % cols
        x = 14 + c * 38.4 if r % 2 == 0 else 14 + (cols - 1 - c) * 38.4
        y = 158 + r * 88
        unit.append((x, y))
    who = man(0, 0, 1.3) + rrect(25, 46, 12, 24, 3)
    return svg(shape("btn-traveller", who) + stamp("btn-traveller", unit, "b", 0, 12) + out, f"{n} travellers with bags in a line that leads to an aircraft.", f"One traveller in the picture is {per} people, on an average day.")


def tents(n, per):
    out, rows = path("M0 420V120C120 60 260 100 360 90S540 40 600 80V420z", "c"), 6
    cols = math.ceil(n / rows)
    unit = []
    for i in range(n):
        r, c = i // cols, i % cols
        x, y = 12 + c * (576 / cols) + (r % 2) * 14, 128 + r * 48
        unit.append(f"M{n1(x)} {n1(y + 34)}l20-32l20 32h-15l-5-14l-5 14z")
    return svg(out + split(unit, "a"), f"{n} tents on a hillside.", f"One tent is {per:,} people.")


def snipped(rows, amount):
    """A note for each country with the fee cut off its end."""
    out, dy = "", 404 / len(rows)
    for i, (name, v) in enumerate(rows):
        y, full = 8 + i * dy, 420
        cut = full * v / 100 * 1
        out += path(rrect(172, y, full - cut, dy - 14, 4), "b", i) + path(disc(172 + 44, y + (dy - 14) / 2, (dy - 14) / 3), "w", i)
        out += path(f"M{n1(172 + full - cut + 3)} {n1(y - 1)}l{n1(cut)} 4l-4 {n1(dy - 16)}l-{n1(cut - 3)} 0z", "a", i + 4)
        out += text(160, y + dy * .5, name, "end", 21) + text(172 + full - cut - 12, y + dy * .5, f"${amount * v / 100:.0f} taken", "end", 22, "t onb")
    return svg(out, f"Notes of ${amount} with the end cut off. " + ", ".join(f"{k} {v:.1f}%" for k, v in rows) + ".", f"Each note is ${amount} sent home. The cut end is what sending it costs.")


def suitcases(v):
    out = path(man(18, 96, 4.4), "c", 0)
    x = 142
    for i in range(math.ceil(v)):
        f = min(1, v - i)
        w = 96 * f
        out += path(rrect(x, 190, w, 150, 12 if f == 1 else 6), "a", i + 1) + (path(f"M{x + 28} 190v-26h40v26", "la thick", i + 1) + path(rect(x + 20, 190, 9, 150) + rect(x + 67, 190, 9, 150), "k", i + 1) + path(disc(x + 20, 348, 8) + disc(x + 76, 348, 8), "k", i + 1) if f == 1 else "")
        x += 104
    out += path(rect(10, 356, 580, 5), "k") + text(70, 398, "1 resident") + text(370, 398, f"{v:.1f} visitors")
    return svg(out, f"One resident beside {math.floor(v)} suitcases and part of another.", "One suitcase is one visitor in the year.")


# ------------------------------------------------------------ safety and the law, deciding and counting

def cells(share, pop):
    """A hundred barred doors."""
    a, b = round(pop), round(share)
    door = lambda c: rrect(c[0], c[1], 23, 70, 3)
    cs = grid(100, 20, 10, 8, 29.2, 82)
    one, bars = door((0, 0)), "".join(rect(5 + j * 6, 8, 2, 40) for j in range(3))
    out = shape("btn-door", one) + shape("btn-bars", bars) + stamp("btn-door", cs[b:], "b") + stamp("btn-door", cs[:a], "c", 1, 6) + stamp("btn-door", cs[a:b], "a", 8, 5)
    out += stamp("btn-bars", cs, "k", 0, 1)
    return svg(out, f"100 barred doors. {a} are one colour, for the share of the population, and {b - a} more are another.", f"One door is 1 undertrial prisoner in 100. The first {a} match the share of the population. The {b - a} after them are the excess.")


def lamps(n):
    cols = 16
    unit = []
    for i in range(n):
        x, y = 22 + (i % cols) * 37, 26 + (i // cols) * 44
        unit.append((x, y))
    flame, dish = "M0-16c9 10 10 15 6 21c-3 4-9 4-12 0c-4-6-3-11 6-21z", "M-13 11h26c-2 8-7 10-13 10s-11-2-13-10z"
    return svg(shape("btn-flame", flame) + shape("btn-dish", dish) + stamp("btn-dish", unit, "b", 0, 1) + stamp("btn-flame", unit, "a", 1, 14), f"{n} oil lamps.", "One lamp is one woman or girl killed on one average day.")


def papers(a, b, la, lb):
    out = ""
    for k, (v, name) in enumerate(((a, la), (b, lb))):
        rnd, x, n = random.Random(k + 1), 34 + k * 290, round(v)
        rows = []
        for i in range(100):
            rows.append(rect(x + rnd.randint(-5, 5), 352 - i * 3.3, 236, 2.6))
        out += split(rows[n:], "b", 4 + k) + split(rows[:n], "a", k)
        out += text(x + 118, 392, name, size=25)
    return svg(out, f"Two stacks of 100 sheets. {round(a)} are coloured in the first and {round(b)} in the second.", "One sheet is 1 in every 100 bills. A coloured sheet went to a committee.")


def cut_up(a, b, la, lb):
    """The same square cut into two different numbers of pieces."""
    out = ""
    for k, (n, name) in enumerate(((a, la), (b, lb))):
        rnd, x0, size = random.Random(n), 12 + k * 300, 276
        rows = max(1, round(math.sqrt(n)))
        base, extra = divmod(n, rows)
        lines, y = "", 40.0
        for r in range(rows):
            m = base + (1 if r < extra else 0)
            h = size / rows
            ws = [1 + rnd.random() * .7 for _ in range(m)]
            t = sum(ws)
            x = x0
            for w in ws[:-1]:
                x += size * w / t
                lines += f"M{n1(x)} {n1(y)}v{n1(h)}"
            y += h
            if r < rows - 1:
                lines += f"M{x0} {n1(y)}h{size}"
        out += path(rect(x0, 40, size, size), "a" if k else "b", k * 3) + path(lines, "lw hair", k * 3 + 1)
        out += text(x0 + size / 2, 356, f"{n} districts", size=28) + text(x0 + size / 2, 392, name, size=24)
    return svg(out, f"One square cut into {a} pieces and the same square cut into {b}.", "Each piece is one district. The pieces are not a map.")


def ledger(pct):
    n = round(pct)
    out = path("M300 34c-60-26-180-26-286-10v366c106-16 226-16 286 10c60-26 180-26 286-10v-366c-106-16-226-16-286 10z", "w") + path(rect(298, 34, 4, 362), "k")
    a, b = "", ""
    A, B = [], []
    for i in range(100):
        c, r = i // 25, i % 25
        x = 34 + c * 130 + (18 if c > 1 else 0)
        d = rect(x, 48 + r * 13.2, 112, 8)
        (A if i < n else B).append(d)
    out += split(B, "f") + split(A, "a", 1)
    return svg(out, f"A census ledger with 100 lines. {n} are filled in.", "One line is 1 in every 100 Hindus counted in 1931.")


def tabs(total, hot):
    """Rows of file tabs, drawn as dashed lines so a thousand of them stay light."""
    cols = 45
    dx, dy = 584 / cols, 404 / math.ceil(total / cols)
    def rows(a, b, cls, start):
        out = []
        for r in range(a // cols, math.ceil(b / cols)):
            c0, c1 = max(a, r * cols) - r * cols, min(b, (r + 1) * cols) - r * cols
            out.append(f"M{n1(8 + c0 * dx)} {n1(8 + (r + .5) * dy)}h{n1((c1 - c0) * dx - 3)}")
        return "".join(path(d, cls, start + k // 2, f' stroke-width="{n1(dy - 4)}" stroke-dasharray="{dx - 3:.3f} 3"') for k, d in enumerate(out))
    return svg(rows(hot, total, "sb", 0) + rows(0, hot, "sa", 1),
               f"{total:,} file tabs. {hot} are coloured.", "One tab is one entry on the list. A coloured tab is filed under a year that is not its own.")


def chamber(seats, hot):
    """Seats in four rows of a half circle."""
    rows, radii = 5, [120, 160, 200, 240, 280]
    per = [round(seats * r / sum(radii)) for r in radii]
    per[-1] += seats - sum(per)
    spots = []
    for r, m in zip(radii, per):
        for i in range(m):
            t = math.pi * (i + .5) / m
            spots.append((t, 300 - r * math.cos(t), 340 - r * math.sin(t)))
    spots.sort()
    mid = len(spots) // 2
    on = {mid - 4, mid + 1, mid + 6} if hot == 3 else set(range(hot))
    out = split([disc(x, y, 12.5) for i, (_, x, y) in enumerate(spots) if i not in on], "b") + split([disc(x, y, 12.5) for i, (_, x, y) in enumerate(spots) if i in on], "a", 11)
    out += path(rrect(250, 344, 100, 34, 6), "k")
    return svg(out, f"A half circle of {seats} seats. {hot} are coloured.", "One dot is one seat in parliament.")
