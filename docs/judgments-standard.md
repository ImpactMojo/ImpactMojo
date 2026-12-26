# The Law Docket

The [Law Docket](https://www.impactmojo.in/law-guides/development-law-docket.html) lists 211 judgments that changed what development organisations, public programmes and rights-holders in India can do. It runs from 1950 to 2026.

It helps you find your way. It is not legal advice. The summaries are ours, and the linked judgment is what counts. Ask a lawyer about your own case.

## For readers

Each entry says what the court decided, what changed in practice and whether the judgment still stands.

| Status | What it means |
|---|---|
| Good law | It stands and is applied as decided |
| Codified | Parliament or a legislature wrote it into law, and the statute now governs |
| Modified | A later bench narrowed or reworked it |
| Partly overruled | Part of it no longer holds |
| Overruled | It is no longer good law |
| Under reference | A larger bench has been asked to look at it again |

Read the status before the summary. A famous case may have been changed since, and the note on the entry says how.

### What is covered

| Decade | Judgments |
|---|---|
| Before 1980 | 21 |
| 1980s | 35 |
| 1990s | 35 |
| 2000s | 35 |
| 2010s | 44 |
| 2020s | 41 |

The decades are balanced on purpose, so that recent cases do not crowd out the ones they rest on. Of the 211, 193 are from the Supreme Court of India. The others come from High Courts, the National Green Tribunal and a consumer commission. District and trial court decisions are left out because they bind only the parties. The docket covers Indian courts only.

The docket has two groups: 35 judgments on how organisations operate, such as registration, tax and employment, and 176 on people's rights and public programmes.

## How an entry is checked

1. The case is opened, and its name, court and year are confirmed against the text.
2. Terms that the summary depends on must appear in the judgment. If they do not, the entry is not published.
3. Later history is searched for: a larger bench, a review, an amendment or a new Act. The result sets the status.
4. The entry records the date of the check, the source and what was checked.

These steps confirm that a case exists, what it is called and when it was decided. How we describe its meaning is an editor's judgement. Do not describe the docket as verified case law.

## For contributors: adding an entry

The data is `data/judgments.json`.

1. Confirm the name and the year against the judgment text. A search can return a different case with the same parties.
2. Write `holding`, which is what was decided, and `what_changed`, which is what a practitioner does differently. If you cannot write the second, the case may not belong.
3. Set `status`. There is no value for "unknown", because an unchecked entry must not be published. Every status except `good-law` needs a `status_note`.
4. Tag `statutes` with the law guide it belongs to, and set `layer`.
5. Fill in `verified` with the date, the source and what you checked.
6. Run `python3 scripts/build-law-guide-cases.py`, which writes the cases into the guides and site search, then `python3 scripts/check-judgments.py`.

Never rename an `id`. Other pages and site search link to it.

Do not name a survivor of sexual violence, even where a report did.

## Related

- [The law guides](https://www.impactmojo.in/law-guides/), on the laws that organisations meet most often
- [PolicyDhara](policydhara-guide.md)
