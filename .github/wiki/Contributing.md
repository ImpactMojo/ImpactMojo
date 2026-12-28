# Contributing to ImpactMojo

_This is a copy. [The original](https://github.com/ImpactMojo/ImpactMojo/blob/main/CONTRIBUTING.md) is changed first._

Corrections, teaching material and code are all welcome. This page says how to send each one.

## Without GitHub

| You want to | Go to |
|---|---|
| Report something broken or wrong | [Known Issues](https://www.impactmojo.in/about.html#known-issues). There is a form under the board |
| Offer a handout, reading companion, investigation, Deep Dive, Free Studio tool or course | [Contribute](https://www.impactmojo.in/about.html#contribute). A few lines are enough, and we reply within two weeks |
| Correct a translation | Write to [hello@impactmojo.in](mailto:hello@impactmojo.in) with the page address and the better wording. Translations are made by machine, so corrections from readers matter |
| Ask a question | [Contact](https://www.impactmojo.in/about.html#contact) |

Material we publish carries your name, is free to read, and is licensed under CC BY-NC-ND 4.0.

## With GitHub

1. Fork the repository and clone your fork.
2. Start a server with `python3 -m http.server 8000` and open `http://localhost:8000`.
3. Make a branch: `git checkout -b fix/short-description`.
4. Make the change and run the checks listed in the [README](https://github.com/ImpactMojo/ImpactMojo/blob/main/README.md#before-you-open-a-pull-request).
5. Look at the page on a phone-sized screen and a desktop one, in light and dark.
6. Commit, push and open a pull request.

`npm install` switches on two Git hooks. One stops secrets, `debugger` statements and merge markers from being committed. The other checks that a commit message starts with one of these words:

| Prefix | For |
|---|---|
| `Add:` | A new page, tool, course or feature |
| `Fix:` | A defect |
| `Update:` | A change to something that exists |
| `Translate:` | Translation work |
| `Docs:` | Guides and this file |
| `Refactor:` | Code moved or tidied with no change for readers |
| `Test:`, `CI:`, `Chore:` | Tests, pipelines and maintenance |

## Pull requests

- Keep each one to a single change, and say what a reader will notice.
- Add a screenshot when the look of a page changes.
- If you fix a defect, open an issue labelled `bug` first and cite its number. The [public board](https://www.impactmojo.in/about.html#known-issues) is drawn from those issues. [How defects get recorded](https://github.com/ImpactMojo/ImpactMojo/blob/main/docs/bug-reporting.md) explains the order.
- Do not edit a generated page by hand. Change the data or the builder in `scripts/` and run it.
- If you add or remove content, change `data/counts.json` first, then run `python3 scripts/check-counts.py` to find every sentence that gives the old number.

## Writing

- Write full, plain sentences with facts in them, for someone with two or three years in the field.
- Use examples from across South Asia, and name the country.
- Give the source of every figure, and open the source before you cite it.
- Call our own made-up teaching data dummy data, and label it on the page.
- Use sentence case for headings. Do not use em dashes or emoji.

[The content guide](https://github.com/ImpactMojo/ImpactMojo/blob/main/docs/content-guide.md) lists what each kind of page needs.

## Code

- Pages are plain HTML, CSS and JavaScript. Please do not add a framework or a build step.
- Every control needs a name a screen reader can read, and must work from the keyboard.
- Text needs a contrast of 4.5 to 1 in both themes.
- Never commit a key, a password or anyone's personal data.

## Conduct and licence

Everyone taking part follows the [Code of Conduct](https://github.com/ImpactMojo/ImpactMojo/blob/main/CODE_OF_CONDUCT.md). By contributing you agree that code is released under the MIT licence and educational content under CC BY-NC-ND 4.0, as set out in [LICENSE](https://github.com/ImpactMojo/ImpactMojo/blob/main/LICENSE).
