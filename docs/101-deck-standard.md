# The 101 course standard

What a 101 course must contain before it is published. `scripts/check-decks.py` enforces the numbers in CI. The [flagship standard](flagship-course-standard.md) covers the longer courses.

## The numbers

| Measure | At least |
|---|---|
| Words a slide, on average | 130 |
| Tables | 7 |
| Two-column slides | 28 |
| Figures | About one a slide |

Below 130 words, a slide usually has room to name an idea and none to explain it. The floor was set in August 2026, when the courses fell into two groups with nothing between them: thin ones at 67 to 81 words a slide and full ones at 136 or more. All of them now clear it.

Do not reach the number by padding. A table that compares three designs, or a two-column slide with an idea beside a case, adds words because it adds teaching.

## The content

- Every statistic names its survey, year and publisher on the slide.
- A chart names the source whose figures it carries, or says that the values are dummy data for teaching. Do not write "patterned on" a named survey, because a reader will take the numbers for the survey's.
- Chart labels hold characters and never HTML codes, because a canvas prints the code. `scripts/check-chart-labels.py` checks this.
- Our own summaries never go inside quotation marks.
- If a paragraph could move to another course unchanged, rewrite it.

## The build

1. Write the course from the template, `101-courses/data-lit.html`, or from a spec in `scripts/deck-builder/specs/`. If a course has a spec, change the spec as well.
2. Add it to `data/decks.json`, `data/search-index.json`, `sitemap.xml` and `data/counts.json`.
3. Run `python3 scripts/check-decks.py`, `check-deck-specs.py`, `check-chart-labels.py` and `check-counts.py`.
4. Render its course notes as `.claude/rules/testing.md` describes.
5. Read every slide at the width of a phone, in light and dark.

When you correct a figure in a course, correct it in the course notes too. Nothing compares them.

## Courses under repair

`DECK_BACKLOG` in the check lists courses that are allowed to be below the floor for a while. It is empty. A course that is on the list and clears the floor fails the check until you take it off.
