# API reference

## The public API

ImpactMojo has a read-only API for people who want to list our material on their own site. It needs no key. The [API page](https://www.impactmojo.in/api-docs.html) has full examples.

Base address: `https://www.impactmojo.in/api/v1`

| Request | Returns |
|---|---|
| `GET /catalog` | Items, filtered with `type`, `q` and `limit` |
| `GET /courses` | All courses |
| `GET /courses/:slug` | One course |
| `GET /stats` | Current counts |

```bash
curl "https://www.impactmojo.in/api/v1/catalog?type=game&limit=5"
```

Keep to about 60 requests a minute and store the answers for a while. Link to our pages when you show them. The content licence applies to what you receive.

## For contributors: internal functions

These serve our own pages. They can change without notice, so do not build on them.

### Supabase

| Function | What it does |
|---|---|
| `serve-course-content` | Sends the text of a flagship module |
| `issue-certificate` | Checks progress and issues a certificate |
| `mint-resource-token` | Gives a five-minute pass for the DevEconomics Toolkit |
| `send-notification`, `send-push` | Send notices to a reader who asked for them |
| `status-alert` | Emails the maintainers |

### Netlify

| Function | What it does |
|---|---|
| `form-submit`, `submission-created`, `confirm` | Receive forms and orders and send files after a payment is checked |
| `pack-content` | Sends paid Practice Pack modules after checking the reader's session |
| `partner-api` | Answers the public API |
| `advisor-panel` | Runs the AI Advisory Board for the Professional plan |
| `translate` | Translates page text |
| `status-probe`, `status-history` | Check the site and keep the record for the status page |

Tables in the database have row-level security. A signed-in reader can read and change only their own rows. `scripts/check-supabase-anon.py` tests every day that a visitor without an account cannot read private tables.

## Related

- [MCP server](mcp-server-guide.md), for AI assistants
- [Architecture](architecture.md)
