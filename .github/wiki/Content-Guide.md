# Content guide

_This is a copy. [The original](https://github.com/ImpactMojo/ImpactMojo/blob/main/docs/content-guide.md) is changed first._

For people who write or edit pages. Read [contributing](https://github.com/ImpactMojo/ImpactMojo/blob/main/docs/contributing.md) first and send an outline before you draft.

## Formats

| Format | Size | Must have |
|---|---|---|
| Handout | One or two pages | A task, not only text |
| 101 course | About 100 slides | Sources on charts, a closing summary. See the [101 standard](https://github.com/ImpactMojo/ImpactMojo/blob/main/docs/101-deck-standard.md) |
| Flagship course | 10 to 16 modules | Quizzes, a lexicon, readings. See the [flagship standard](https://github.com/ImpactMojo/ImpactMojo/blob/main/docs/flagship-course-standard.md) |
| Reading Companion | One book | The argument in order, a South Asian reading, questions |
| Deep Dive | 10 to 40 readings | An opening note with a point of view, and a note on every reading |
| Investigation | One question | A public claim, open data, a verdict and what the data cannot show |
| Case challenge | 90 minutes | A message, papers, a worked answer, a scoring guide |
| Free Studio tool | Several steps | A worked example, an export and no sign-in |
| Game | 10 to 20 minutes | Rules on one screen and questions for afterwards |
| Law Docket entry | One judgment | The rules in the [docket standard](https://github.com/ImpactMojo/ImpactMojo/blob/main/docs/judgments-standard.md) |

## Writing

- Use plain, full sentences with facts in them. Explain a term the first time you use it.
- Begin with what the reader can do.
- Write headings in sentence case.
- Do not use em dashes, emoji, slogans or praise for our own work.
- Name the place. "A block in Purnia district" helps more than "a rural area".

## Evidence

- Open every source you cite. Do not cite from a summary.
- Give the year and the population of every figure.
- Prefer a published figure to a made-up one. Where a teaching example needs made-up numbers, label them as dummy data on the page.
- Never put quotation marks round our own words.
- Do not name or describe a private person, and do not give a detail that could identify a survivor of violence.

## Access

- Every image needs a text description that says what it shows.
- Do not rely on colour alone.
- Check the page on a phone, in light and dark, and with the keyboard only.

## For people who add files

Counts live in `data/counts.json`. Change the number there and run `python3 scripts/check-counts.py`. A new page also needs an entry in `data/search-index.json` and `sitemap.xml`. Many list pages are written by scripts, so check whether a file says that it is generated before you edit it. [Architecture](https://github.com/ImpactMojo/ImpactMojo/blob/main/docs/architecture.md) explains how the pieces fit, and `.claude/rules/testing.md` lists the checks.

### Adding a Deep Dive

1. Copy `DeepDives/_template.html` to `DeepDives/<name>.html` and fill it in.
2. Add the entry to `data/deep-dives.json`, with the number of readings.
3. Add it to the list in `DeepDives/index.html`.
4. Run `python3 scripts/check-deep-dives.py`.

## Translations

The site is translated by machine. If you find a wrong translation, send the page, the sentence and your correction to hello@impactmojo.in.
