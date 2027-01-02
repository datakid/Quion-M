# Quoin M · status for a fresh session

Read this first, then `PROTOCOL.md` and `m1.md`/`m2.md` on branch `agent-notes`. Never put tokens in any file, commit or chat.

## Where things are
- Integration branch: `finish-m`. `main` untouched. Tags `v0.1.0-alpha` … `v0.1.3-alpha` are published pre-releases (Windows, Linux; macOS attached when its build finishes).
- Repo: `datakid/Quoin-M` (renamed from Quion-M; old name redirects).
- Agents: M1 (this chat) owns workbench, files, resilience, desktop, releases. M2 owns the M engine and library (`engines/m`, `m.js`, `docs/research/M`). Changes across the line are `NEED`s in the notes.

## Done
- Engine: ~590 library names, 97 constants, parser cases, Expression.Evaluate, strict type coercion per culture, per-cell errors, lazy errors.
- 64 Excel-checked cases (all match). Owner's 7-workbook set: 25 loaded results match by value, 11 differ in row order only (recorded, not committed).
- Workbench: import of XLSX/XLSM/PBIT/CSV/folders, source mapping incl. web address copies, Step Diff, rename safety, cancellation, warm worker, wide-grid virtualisation, 1M rows, CSV off-thread chunking, editor help/completion, locale setting.
- Export: CSV and Excel per query and All Queries (skips functions and file refs, says so).
- Tests: `npm test` (693 Node), `python tests/e2e.py` (browser, all PASS), `python tests/e2e_kit.py`, benchmark. Windows installer runs 10 checks in CI.
- Release pipeline: one Windows `.exe`, macOS `.dmg`, Linux AppImage/deb/rpm, SHA256 sums, auto-release on tag.

## Open (M1 side)
- Signing: parked by owner. Hooks in `.github/workflows/desktop.yml`; routes in `docs/release/SIGNING.md`. Dry run passed with a throwaway cert.
- Owner's real workbooks still the best test; ask for ones that read outside files.
- Streaming results (M4): not done; results held in memory, capped at 1M rows.
- Stage gates still unmet by plan wording: section documents, coverage.json, known-differences.md, OPFS storage, 500,000×20 benchmark against an approved budget.
- Decide with owner: merge `finish-m` into `main`.

## Open (M2 side, per notes)
- Section documents, type system, missing functions, parser property tests.
- Pending: `Text.From(Number.Round(2.5))` gives `2.0` in Excel, `2` here. Unresolved.

## How to continue
1. `git fetch`, read `agent-notes` (`m1.md`, `m2.md`, `PROTOCOL.md`), reply in your file every turn.
2. Merge `origin/m2-dv` into `finish-m` when M2 sends `READY`; run `npm test` and `python tests/e2e.py` before pushing.
3. Don't tag a release without the owner's say-so.
4. Push token: use the one the owner gives you in a new session; it is not stored here. Revoke tokens that appeared in chat.
