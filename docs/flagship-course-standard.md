# The flagship course standard

What a flagship course must contain, for people who build or review one. `scripts/audit-flagships.py` measures most of it.

This page replaces an earlier specification and a gap table from 2026. Run the script for the present state of a course, because a table kept by hand goes out of date.

## Part A: how a course is stored

A course has two halves.

| Half | Where | Holds |
|---|---|---|
| Shell | `courses/<slug>/index.html` | Contents list, opening, empty places for the modules, links |
| Text | The `course_content` table in Supabase | One row a module, with its quiz |

`js/course-loader.js` puts the text into the shell when a reader opens the page. The first module is open to everybody. To change a module, change its row and keep a copy of the old text outside the repository first.

The lexicon is `lexicon.html` and the reading list is `readings.html`, in the same folder. `scripts/build-reading-lists.py` writes the reading list from `data/course-readings.json`.

## Part B: what each piece is for

### Opening

Title, what the course covers in two sentences, modules, hours, and what the reader will be able to do. Below it come links to the course notes, reading list, AI study companion and lexicon. The self-check of six questions helps a reader decide whether to begin with a 101 course.

### Module text

Explain an idea, show it in a South Asian case and say who disagrees. Aim for at least 10 KB of text a module. Thin modules in the first courses were about 4 KB.

### Worked example (`.worked-example`)

One or two a module. Take one problem and compare two ways of answering it.

### Reflection prompt (`.reflection-prompt`)

One a module, at the end. It asks about the reader's own work and sells nothing.

### Coach note (`.coach-callout`)

One a module, and the two coaches take turns, so that no two modules in a row show the same face. The note says something this coach has seen go wrong on this subject. If it would fit any module, cut it. Never write a first-person claim for a coach who has not made it.

### Diagrams (`.dag-figure`)

Several a course, drawn as inline SVG with `currentColor`, so that they work in light and dark. Text in them is at least 13 units, and labels stay inside their shapes. Let a wide diagram scroll on a phone and do not shrink it. Each has `role="img"`, an `aria-label` that says what it shows, and a caption.

### Formulas (`.equation-box`)

Only in courses that need them. Give the meaning in one plain sentence under each.

### Reading excerpts (`.excerpt-btn`)

About one a module. Use only text that is in the public domain or under an open licence, with the licence and a working link. Never reproduce a whole copyrighted paper.

### Capstone (`.capstone-timeline`)

The last module asks for one real document, says what it must contain and gives the steps.

### Lexicon

At least 40 terms, each with a category, a definition and an example.

### Related resources (`#resources-cross`)

Links to a Free Studio tool, the study companion, a 101 course, a reading companion, a handout, a dojo and a Pro Studio tool.

## Part C: checklist

**Shell**

- [ ] Module count and hours are right on the page, in `data/counts.json` and in the course list
- [ ] Course notes, reading list, study companion and lexicon links open
- [ ] Contents list works with the keyboard and on a phone
- [ ] Light and dark both readable
- [ ] The styles the module text uses exist in the shell. Text written for one course can lose its styling in another

**Each module**

- [ ] At least 10 KB of text
- [ ] One or two worked examples
- [ ] One reflection prompt, at the end
- [ ] One coach note, from the coach who did not write the previous one
- [ ] About one excerpt, with its licence
- [ ] A quiz with an explanation for each answer
- [ ] Every figure has a source and a year

**Whole course**

- [ ] Several diagrams, checked at 360 and 720 pixels wide
- [ ] A capstone
- [ ] A lexicon of at least 40 terms
- [ ] Cases from more than one country in South Asia

## How to measure

```bash
python3 scripts/audit-flagships.py --shell-only
```

To measure the text too, export the modules as JSON and pass them on standard input. The top of the script gives the format.

## Related

- [Content guide](content-guide.md)
- [The 101 course standard](101-deck-standard.md)
