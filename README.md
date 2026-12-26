# ImpactMojo

[![CI](https://github.com/ImpactMojo/ImpactMojo/actions/workflows/ci.yml/badge.svg)](https://github.com/ImpactMojo/ImpactMojo/actions/workflows/ci.yml)
[![Code: MIT](https://img.shields.io/badge/code-MIT-blue.svg)](LICENSE)
[![Content: CC BY-NC-ND 4.0](https://img.shields.io/badge/content-CC%20BY--NC--ND%204.0-lightgrey.svg)](https://creativecommons.org/licenses/by-nc-nd/4.0/)

ImpactMojo teaches development practice in South Asia: how to plan a programme, collect data, judge evidence, read a budget and use the law. Everything you learn from is free and opens without an account.

**Site:** [www.impactmojo.in](https://www.impactmojo.in) | **Guides:** [www.impactmojo.in/docs](https://www.impactmojo.in/docs/) | **Email:** [hello@impactmojo.in](mailto:hello@impactmojo.in)

## Who it is for

- Programme, monitoring and research staff in NGOs, foundations and government
- University teachers and their students in development, economics, public policy and social work
- Trainers who need decks, games and printed sheets for a session
- Anyone who has been handed a logframe, a questionnaire or a survey file and has to do something with it

## What is on it

The numbers come from [`data/counts.json`](data/counts.json), and a check in CI fails when a page or this file disagrees with it.

| Learn | |
|---|---|
| [Flagship courses](https://www.impactmojo.in/courses/) | 23 flagship courses, most of them 12 to 24 hours, each with a lexicon and a self-check |
| [101 Series](https://www.impactmojo.in/101-courses/) | 84 foundational courses, each about a hundred slides on one topic |
| [Code School](https://www.impactmojo.in/code/) | R, Python, SQL and office software, on development data |
| [Simulations](https://www.impactmojo.in/Games/) and [Game Library](https://www.impactmojo.in/game-library.html) | 135 games: 18 simulations and 117 puzzles |
| [Case challenges](https://www.impactmojo.in/challenges.html) | 25 cases with papers to read, a decision to write and a scoring guide |
| [Practice Packs](https://www.impactmojo.in/practice-packs/) | 18 packs that each end in one work document. The first two modules of every pack are free |

| Make something | |
|---|---|
| [Free Studio](https://www.impactmojo.in/Labs/) | 41 tools for logframes, samples, budgets, briefs and more. Exporting is free |
| [Pro Studio](https://www.impactmojo.in/premium-tools/) | 7 tools that are free to try and need a paid plan to download from |
| [NudgeKit](https://www.impactmojo.in/bct-repository.html) | 203 behaviour change techniques, with South Asian study results where they exist |
| [Survey Instruments](https://www.impactmojo.in/survey-instruments.html) | Validated questionnaires, with who may use them and how they are scored |

| Look something up | |
|---|---|
| [Data Room](https://www.impactmojo.in/explorers.html) | 26 data explorers built on official surveys and records |
| [Dataverse](https://www.impactmojo.in/dataverse.html) | 373 datasets, APIs and tools for research on South Asia |
| [Law Guides](https://www.impactmojo.in/law-guides/) and [Law Docket](https://www.impactmojo.in/law-guides/development-law-docket.html) | 8 law guides, and Indian judgments since 1950 with their present status |
| [Reading Companions](https://www.impactmojo.in/BookSummaries/) | 191 reading companions to books on development, politics, caste, gender and data |
| [Handouts](https://www.impactmojo.in/handouts.html) | 84 handouts to print |
| [Investigations](https://www.impactmojo.in/DataNotes/), [Deep Dives](https://www.impactmojo.in/DeepDives/), [Timelines](https://www.impactmojo.in/timelines/), [Field Notes](https://www.impactmojo.in/field-notes/) | Claims checked against public data, annotated reading lists, histories, and short observations from fieldwork |

[The catalogue](https://www.impactmojo.in/catalog.html) lists every item. [Plans](https://www.impactmojo.in/premium.html) sets out what is paid for, and [Transparency](https://www.impactmojo.in/about.html#transparency) says who the site reaches and where the money comes from.

## Use it in teaching

- **Present.** Every 101 deck runs from the browser with the arrow keys, and each slide has its own address, such as `mel-basics.html#s42`.
- **Assign.** [Courses for your LMS](https://www.impactmojo.in/lms-export.html) packages any course as SCORM or Common Cartridge for Moodle, Canvas or Blackboard, or as a single HTML file.
- **Mark.** Students can put their name on work made in the LogFrame Builder, and the [Gradebook](https://www.impactmojo.in/gradebook.html) turns a folder of those files into one table.
- **Print.** Handouts, kits and posters may be copied for a class with credit to ImpactMojo.

[Teach with ImpactMojo](https://www.impactmojo.in/teach.html) has plans for a term, a training day and a team at work.

## How the repository is laid out

The site is static HTML, CSS and JavaScript. There is no framework and nothing to compile.

| Folder | What it holds |
|---|---|
| `courses/`, `101-courses/`, `code/` | Flagship courses, slide decks and coding courses |
| `Games/`, `Labs/`, `premium-tools/`, `practice-packs/` | Simulations, Free Studio, Pro Studio and Practice Packs |
| `BookSummaries/`, `Handouts/`, `DeepDives/`, `DataNotes/`, `timelines/`, `field-notes/`, `specials/` | Things to read |
| `law-guides/`, `by-the-numbers/`, `fundamentals/`, `theories/`, `research-to-action/` | Law, single-chart pages, concept explorers, theories and posters |
| `data/` | The JSON the pages read, including `counts.json`, `search-index.json` and `judgments.json` |
| `js/`, `css/` | Shared scripts and styles. `js/site-chrome.js` draws the top bar and footer on every page |
| `scripts/` | Builders that write pages from data, and the checks CI runs |
| `netlify/functions/`, `supabase/` | Forms, orders, sign-in, certificates and email |
| `docs/` | The guides published at `/docs/` |
| `mcp-server/` | A server that lets an AI assistant search the site's data |

Many pages are written by a script. If a page carries markers such as `catalog:generated`, or a builder of the same name exists in `scripts/`, change the data or the builder and run it again.

## Run it on your computer

You need Python 3, or Node 22 or later.

```bash
git clone https://github.com/ImpactMojo/ImpactMojo.git
cd ImpactMojo
python3 -m http.server 8000
```

Open `http://localhost:8000`. Sign-in, forms and orders use live services, so they will not work fully from a local copy.

## Before you open a pull request

Run the checks that fit your change. All of them run again in CI.

| If you changed | Run |
|---|---|
| Any page or guide | `python3 scripts/check-counts.py`, `python3 scripts/check-no-em-dashes.py`, `python3 scripts/check-copy-tells.py`, `python3 scripts/check-internal-links.py` |
| HTML or inline CSS | `python3 scripts/check-html-nesting.py`, `python3 scripts/check-inline-css.py`, `python3 scripts/check-viewport.py` |
| JavaScript inside a page | `node scripts/check-inline-js.mjs` |
| Colours | `python3 scripts/check-theme-tokens.py`, and look at the page in light and dark |
| A file in `data/` | The builder that reads it, with `--check` |
| A new page | `python3 scripts/build-social-tags.py`, `python3 scripts/check-search-coverage.py` |

Then open the page at phone width and at desktop width.

## Contribute

You do not need to write code. You can [report a problem](https://www.impactmojo.in/about.html#known-issues), [offer a handout, a reading companion, an investigation or a course](https://www.impactmojo.in/about.html#contribute), or correct a translation. [CONTRIBUTING.md](CONTRIBUTING.md) covers both routes. Please report a security problem privately, as [SECURITY.md](SECURITY.md) explains.

## Licence

| What | Licence |
|---|---|
| Source code: `js/`, `supabase/`, stylesheets, configuration and build scripts | [MIT](LICENSE) |
| Educational content: courses, handouts, page text, data and images | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |

You may share and teach with the content if you credit ImpactMojo, do not sell it and do not change it. Material that needs a paid plan may not be passed on without written permission. The full terms are in [LICENSE](LICENSE). Datasets that belong to other publishers keep their own terms, which are named on the page that uses them.
