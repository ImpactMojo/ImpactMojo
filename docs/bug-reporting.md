# Reporting a problem

Tell us about a wrong figure, a broken link, a page that does not work or a sentence that misleads.

## How to report

1. Use the [report form](https://www.impactmojo.in/about.html#known-issues), or write to hello@impactmojo.in. If you use GitHub, [open an issue](https://github.com/ImpactMojo/ImpactMojo/issues/new/choose).
2. Give the address of the page.
3. Say what you expected and what you saw.
4. For a wrong fact, add the source that shows the right one.
5. For a page that does not work, add your device and browser.

Send security problems by email only, as [SECURITY.md](https://github.com/ImpactMojo/ImpactMojo/blob/main/SECURITY.md) explains.

## What happens next

Confirmed problems appear under [known issues](https://www.impactmojo.in/about.html#known-issues) with their status. The fix is listed in the [changelog](changelog.md).

## For contributors: file first, then fix

The known issues list is drawn from GitHub issues labelled `bug`. It can show only what was filed. A defect that is fixed without an issue never appears there.

1. File an issue and label it `bug`. Say what a reader sees, in words a reader would use.
2. Fix it.
3. Add a line under `### Fixed` in the changelog that ends with the issue number, as `(#1234)`.
4. Close the issue when the fix is on `main`.

| Situation | File an issue? |
|---|---|
| A reader could have met the problem | Yes |
| A figure, name or date was wrong on a page | Yes |
| You broke and fixed something inside one unmerged branch | No |
| A new feature or a change of design | No. Describe it under Added or Changed |
| A security hole | Not in public. Follow SECURITY.md |

Two checks support this. `scripts/check-fix-issues.py` fails when a new Fixed entry has no issue number. The status page probes the live site and does not depend on anybody filing a report.
