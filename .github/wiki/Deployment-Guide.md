# Deployment

_This is a copy. [The original](https://github.com/ImpactMojo/ImpactMojo/blob/main/docs/deployment.md) is changed first._

For maintainers. The site is hosted on Netlify and built from `main`.

## What happens to a change

1. A pull request gets a preview address and runs the checks.
2. A merge to `main` starts a build. The build command is `scripts/stamp-version.sh`, which stamps the version and renames the offline cache. The repository root is published.
3. The build does not go live by itself. Auto-publishing is locked, and one build is published each day at 20:00 India time.
4. To publish sooner, run the workflow named **Publish locked sites** in the Democracy-by-Design repository for the site `impactmojo`.

## After a merge

```bash
python3 scripts/verify-deploy.py
```

It checks that Netlify built the merge, and starts a build if the notice was missed. A pass means that the build is ready. Look at the live page after the daily publish before you say that a change is live.

## Database functions

Functions in `supabase/functions/` are not deployed by a merge. After a change, deploy the one you changed:

```bash
supabase functions deploy <name>
```

Deploy the function before the page that depends on it.

## The DevEconomics Toolkit

The toolkit is a separate Netlify site, made from `netlify-resource-template/`. It needs `RESOURCE_TOKEN_SECRET`, which has the same value as in Supabase, and `RESOURCE_ID`. Without a valid pass it sends the reader to the sign-in page.

## Rolling back

In Netlify, open the list of deploys and publish the last good one. Then revert the change on `main`, or the next publish will bring it back.

## Related

- [Architecture](https://github.com/ImpactMojo/ImpactMojo/blob/main/docs/architecture.md)
- `.claude/rules/testing.md`, for the checks and why each exists
