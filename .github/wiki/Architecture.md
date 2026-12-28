# Architecture

_This is a copy. [The original](https://github.com/ImpactMojo/ImpactMojo/blob/main/docs/architecture.md) is changed first._

For people who work on the code. The site is static HTML, CSS and JavaScript, with no framework and no bundler.

| Part | Where | What it does |
|---|---|---|
| Pages | The repository | Served as they are |
| Hosting, forms and small server functions | Netlify | `netlify.toml`, `netlify/functions/` |
| Accounts, progress and flagship course text | Supabase | `supabase/functions/`, `supabase/migrations/` |
| Checks | GitHub Actions | `.github/workflows/ci.yml` |

## Where things live

| Folder | Holds |
|---|---|
| `courses/`, `101-courses/` | Flagship course shells and 101 courses |
| `Labs/`, `premium-tools/` | Free Studio and Pro Studio |
| `Games/`, `Handouts/`, `BookSummaries/`, `DeepDives/`, `DataNotes/` | Content, one file to a page |
| `data/` | JSON that pages and scripts read. `counts.json` holds every published count |
| `js/`, `css/` | Shared scripts and styles. `js/site-chrome.js` draws the bar and the footer on every page |
| `scripts/` | Generators and checks |
| `docs/` | These guides |

## How the main parts work

### Flagship courses

A course page in the repository is a shell. `js/course-loader.js` asks the `serve-course-content` function for the text of each module and puts it into the page. The first module is open to everybody.

### Plans

A reader's plan is stored in the `profiles` table. The names in the database are older than the names on the site.

| On the site | In the database |
|---|---|
| Learner | `explorer` |
| Practitioner | `practitioner` |
| Professional | `professional` |
| Team | `organization` |

Pro Studio tools are pages on the main site, and `js/premium.js` asks for a plan at the point of export. The paid modules of Practice Packs are kept on the server and sent by `pack-content` after it has checked the reader's session. The DevEconomics Toolkit is the one tool on a separate site. The `mint-resource-token` function gives a reader a pass that lasts five minutes, and the toolkit exchanges it for a session of a day.

### Search

`js/search.js` loads `data/search-index.json` when somebody opens search. A page that is missing from the index cannot be found.

### Working offline

`service-worker.js` asks the network for a page first and uses a saved copy when there is no connection. Styles and scripts come from the saved copy first and are refreshed in the background. A flagship course can be saved whole.

### Generated files

Many list pages, the sitemap, share cards and parts of the catalogue are written by scripts. Edit the source and run the script. CI runs each one with `--check` and fails if the result is out of date.

## Secrets

Anything in a page or a script can be read by everybody, so only public keys belong there. Server keys are set in Netlify and Supabase and never committed. `.env.example` lists the names.

## Related

- [Deployment](https://github.com/ImpactMojo/ImpactMojo/blob/main/docs/deployment.md)
- [API reference](https://github.com/ImpactMojo/ImpactMojo/blob/main/docs/api-reference.md)
