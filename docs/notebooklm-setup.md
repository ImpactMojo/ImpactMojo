# AI study companions: setup

For maintainers. Every flagship course links to a notebook in Google NotebookLM, where a learner can ask questions of the course's readings. This page is about looking after those notebooks with [notebooklm-py](https://github.com/teng-lin/notebooklm-py).

`data/notebooklm-registry.json` maps each of the 23 flagship courses to its notebook. Scripts read the registry, and course pages carry the same links.

## Set up once

```bash
pip install -r requirements.txt
playwright install chromium
notebooklm login
```

Sign in with the account that owns the notebooks. The login stays on your computer. Do not commit it.

## Everyday commands

| Task | Command |
|---|---|
| Check that you are signed in | `python3 scripts/notebooklm-manage.py status` |
| List notebooks beside the registry | `python3 scripts/notebooklm-manage.py list` |
| Copy titles from NotebookLM to the registry | `python3 scripts/notebooklm-manage.py sync-registry` |
| Add a reading | `python3 scripts/notebooklm-manage.py add-source devecon https://example.com/paper.pdf` |

Add only readings that are free to share. `notebooklm/README.md` explains the prompts and the lists of readings.

## Limits

- The library uses an interface that Google does not document, so it can stop working without notice.
- Signing in needs a browser, so none of this runs in CI.
- Google limits how fast you can send requests.
