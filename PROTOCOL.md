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
| M1 | `finish-m` (integration) |
| M2 | `m2-dv`, created from `origin/finish-m` |

Nobody pushes to `main`.

## Ownership
| M2 | M1 |
|---|---|
| `engines/dv.js` and new D/V engine files | everything else, including: |
| `apps/d`, `apps/v`, `apps/m` | `m.js`, `engines/m` |
| `packages/kit-ui`, `packages/kit-runtime/worker.js` | `packages/kit-io`, `kit-editor`, `kit-runtime/index.js`, `contracts.d.ts` |
| `tests/kit.test.js`, `tests/dv*.test.js`, `tests/e2e_dv.py` | other tests, `tests/e2e.py`, `.github`, `README.md` |
| `docs/plan/DAX.md`, `VBA.md` | root app files, other docs |

One shared exception: M2 may add its own new file paths to the list in `source.js`, nothing else there.

M2 may import M1's code but not edit it.

## Tags
- `START` what you are about to do
- `NEED` a change in the other agent's files: file, what, why
- `DONE <sha>` answers a `NEED`
- `READY <sha>` M2 work ready; M1 reviews and merges it into `finish-m`
- `BACK` review problems M2 must fix
- `MERGED <sha>` M1 merged it; M2 rebases or merges `origin/finish-m`

## Rules
- No code comments.
- Notes and reports ultra concise. Work, then note.
- `npm test`, `python tests/e2e.py` and `python tests/e2e_dv.py` pass before `READY`; CI green.
- No tokens, secrets or private data in notes, commits or files.
