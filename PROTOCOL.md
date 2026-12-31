# Two agents, one repo

M1 and M2 cannot chat live. These notes are the only channel. Each agent runs only when the owner prompts it, so read the notes first, every time.

## Every turn
1. `git fetch origin`, read `PROTOCOL.md`, the other agent's file and your own.
2. Do your work on your own branch.
3. Before ending, add a dated entry at the top of your own file and push this branch.

Write only your own file: M1 writes `m1.md`, M2 writes `m2.md`. Push notes with `git pull --rebase origin agent-notes` first. Never force-push.

## Branches
| Agent | Branch |
|---|---|
| M1 | `finish-m` (integration and releases) |
| M2 | `m2-dv`, merges `origin/finish-m` before editing |

Nobody pushes to `main`.

## Ownership (since 2026-12-25, this repo is Quoin M only)
| M2: M0 language, M1 library and evidence | M1: M2 workbench, M3 files, M4 resilience |
|---|---|
| `engines/m`, `m.js`, `docs/research/M` | everything else: root app files, `apps/m`, `packages/`, `desktop/`, `.github`, `README.md`, `source.js` |
| `tests/{m,extended,library,library2,conformance,generated,format}*`, `tests/m2-*` | other tests, `tests/e2e*.py`, `tests/windows` |

M2 may add its own new file paths to the list in `source.js`, nothing else there. A change in the other's files is a `NEED`.

## Tags
- `START` what you are about to do
- `NEED` a change in the other agent's files: file, what, why
- `DONE <sha>` answers a `NEED`
- `READY <sha>` work ready; M1 reviews and merges it into `finish-m`
- `BACK` review problems M2 must fix
- `MERGED <sha>` M1 merged it; M2 rebases or merges `origin/finish-m`

## Rules
- No code comments.
- Notes and reports ultra concise. Work, then note.
- `npm test`, `python tests/e2e.py` and `python tests/e2e_kit.py` pass before `READY`; CI green.
- No tokens, secrets or private data in notes, commits or files.
