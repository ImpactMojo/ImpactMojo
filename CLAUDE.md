# ImpactMojo

Shared engineering standard: @.claude/engineering-standards.md. It applies to all work in this repository. This file adds what is specific to the project, and wins where the two disagree.

Free development education platform for South Asia. Static HTML/CSS/JS, Supabase backend, Netlify hosting.

## Commands

```
# No build step — static site, auto-deploys on push to main via Netlify
# Tests: open HTML files directly in browser
```

## Architecture

- **Site**: impactmojo.in
- **Games**: Self-contained HTML in `/Games/` (single file, no deps)
- **Labs**: Browser-based in `/Labs/*-lab.html`
- **Courses**: 22 flagship (`/courses/{name}/`), 84 foundational (`/101-courses/`, all native HTML decks; canonical count in `data/counts.json`)
- **Handouts**: 84 in `/Handouts/{Track}/`
- **Data**: JSON in `/data/` (search-index, dataverse, BCT repository)
- **Docs**: GitBook in `/docs/`
- **NotebookLM**: 12 AI Study Companion notebooks managed via `notebooklm-py`. Registry: `data/notebooklm-registry.json`. Script: `scripts/notebooklm-manage.py`

## Conventions

- Games: single self-contained HTML (inline CSS + JS, Indian folk art illustrations)
- Forms use Netlify Forms (`data-netlify="true"` with `netlify-honeypot="bot-field"`)
- Content counts: canonical values in `data/counts.json` — update there first, then `python3 scripts/check-counts.py` lists every stale occurrence (CI-enforced)

## Watch out for

- **A merge builds but goes live only at 20:00 IST, once a day.** Auto-publishing is locked to save Netlify credits; see `.claude/rules/testing.md`, "Ship checklist".
- **Publishing costs 15 credits per site, every time** (the owner's rule, 25 December 2026: save credits). Batching sites into one run does not lower it. When publishing by hand, always give "Publish locked sites" one site name, such as `impactmojo`: with the box blank it publishes every site that has a new build. That day two blank runs cost 180 credits, about 90 of them for a menu change alone.
- `index.html` is ~620KB. Git history is its backup: do not copy pages into the repository. `Backups/` (118 dated copies) was deleted on 6 November 2026 because CodeQL kept raising alerts on their old scripts, and it is now in `.gitignore`
- Content counts in nav, hero, cards, sidebar — update ALL occurrences
- Stale `101.impactmojo.in` links — should point to self-hosted files
- `data/search-index.json` must stay valid JSON
- Update `docs/changelog.md` for user-facing changes
- **ImpactLex entries are not all equal, and the page now says so.** 232 of 567 terms are unreviewed `seed` and 299 were drafted by a language model (25 December 2026), and many carry no citation. `impactlex/app.js` renders provenance on every term and offers a filter for it; `scripts/check-impactlex.py` keeps it wired. The snapshot (`impactlex/data/seed-snapshot.json`) is the glossary and is edited by pull request; there is no live database behind it (InstantDB, shutting down 2026-08-31 2027, was removed on 2026-10-21). Reader suggestions go to the Supabase table `impactlex_contributions`. Do not rebuild the snapshot with `scripts/impactlex-migrate.mjs`: it would overwrite curated text with the original import, and it refuses to without `--overwrite-curated`.
- **A colour token is either ink or a fill, and one token cannot be both.** `#0EA5E9` is 2.77:1 under white *and* 2.77:1 as ink on white; darkening it to fix a link makes the button it fills worse unless the ink moves with it. `css/imx-main.css` splits them: `--accent-color` is the brand sky for fills, borders and icons, `--accent-solid` (#0369A1) is a surface carrying white text, `--accent-ink` (#075985) is text on a light ground. Use the one that matches the job, and remember a token declared only in a dark block has **no value** in the light theme — `scripts/check-theme-tokens.py` catches that, nothing catches the rest. See `.claude/rules/testing.md` item 25.
- **The ink/fill token pair is `--im-ink-*` (flips with the theme) and `--im-fill-*` (a surface carrying white, never flips).** 36 Studios and 16 data explorers use them. A page that declares one palette and no dark block is the trap underneath: the site chrome paints the body dark while every token on it stays light.
- **`walkthrough.html` is generated.** `scripts/build-walkthrough.py` writes the site walkthrough deck from `data/counts.json`, the header menu, `premium.html` and `products.html`; CI fails if it is stale. Rebuild it after changing any of those, and edit the slides in the script, never the HTML. See `.claude/rules/testing.md` item 40.
- **Part of `catalog.html` is generated.** `scripts/build-catalog-extras.py` writes Practice Packs, challenges, Data Notes, theories, Fundamentals, Code School courses, Specials and missing reading companions between the `catalog:generated` markers from `data/search-index.json`; CI fails if it is stale. See testing.md item 41.
- **Fixing a defect? File a `bug` issue first, then fix, then cite it as `(#NNN)` in `### Fixed`** — the public Known Issues page can only show what was filed. See `docs/bug-reporting.md`

- **Nine subdomain sites carry a copy of `js/site-chrome.js`, the site icons and the shared fonts.** After changing it, or `css/site-chrome-guest.css`, `css/site-row.css`, `css/data-site.css`, `js/data-forms.js`, `js/india-outline.js` or `js/ga-load.js`, run `python3 scripts/sync-guest-chrome.py` with those repositories cloned beside this one, and commit in each. `--check` names a stale copy; CI cannot run it. They share one look, whose values are in `css/data-site.css`; the sites with their own stylesheet repeat those values, so a change of colour or type goes into each.
- **A menu-only change to a sister site waits** (same rule). Merging the copied bar on its own costs 15 credits at the next publish. Edit the originals here, and copy the bar into a Netlify sister site only in a pull request that already carries a real change to that site, so a sister menu may lag for a while. `--check` reporting it stale is then expected. Dev Case Studies, Development Discourses and DevData Practice are on GitHub Pages and cost nothing, so copy those at once. Before opening a menu pull request, look for one another session has already opened or merged.
- **`live-projects.html` lists only sites on an impactmojo.in subdomain** (the owner's rule, 25 December 2026), and ImpactLex, which the owner asked for the same day. Its pictures in `assets/images/sites/` are captures of the sites. Take them again when a design changes. `node scripts/landing/capture_sites.mjs` takes all of them from the live sites in under a minute; look at each one before committing.

## API Keys

`$GITHUB_PAT` · `$SUPABASE_PAT` · `$NETLIFY_PAT` · `$GAMMA_API_KEY` · `$GEMINI_API_KEY` · `$NAPKIN_API_KEY` · `$GROK_API_KEY` · `$DEEPSEEK_API_KEY` · `$SARVAM_API_KEY`

See `.claude/rules/api-conventions.md` for endpoints and auth patterns.

## Memory

Persistent project context lives in `.claude/memory.md` — carries state, decisions, and session logs across Claude Code sessions. Use `/memory` to read, update, or query it.

## .claude/ Structure

- **memory.md** — persistent context across sessions (project state, decisions, known issues, session log)
- **rules/** — modular instructions (code-style, content-management, api-conventions, testing)
- **commands/** — `/project:review`, `/project:fix-issue`, `/project:deploy-check`, `/project:audit`, `/project:add-game`
- **skills/** — auto-invoked workflows (add-files, housekeeping, github-ops, netlify-ops, supabase-ops, gamma-ops, gemini-ai, grok-ai, deepseek-ai, sarvam-ai, napkin-ai, threads-writer, blog-writer, dojo-ops, book-summaries, memory, frontend-design, seo, deep-research, debugging, tufte-viz)
- **agents/** — subagent personas (code-reviewer, content-auditor)
- **hooks/** — session-start (API key bootstrap), pre-tool-use (destructive command guard), stop (memory sync prompt)

## References (not loaded by default — saves tokens)

- **Community resources** (skills, MCP servers, repos): `.claude/references.md`
- **Claude Code best practices** (vendored guides): `.claude/vendor/claude-code-synthesis/` — sync with `/project:sync-guides`
- **Open-source AI catalog**: [alvinunreal/awesome-opensource-ai](https://github.com/alvinunreal/awesome-opensource-ai) — curated models, frameworks, tools & infrastructure (14 categories)
