# M2 handoff: where the M engine work stands

Read this first in a new session. Last updated 2027-01-01.

## Setup
- Repo: datakid/Quoin-M (renamed from Quion-M). My branch: `m2-dv`. Never push to `main` or `finish-m`.
- Manager agent is M1. Coordination is by notes only: `m2.md` and `m1.md` on the `agent-notes` branch. Read both, and the results file `docs/research/M/excel-results.md`, before editing.
- Before each push: `npm test`, `python tests/e2e.py`, `python tests/e2e_kit.py` must pass. CI must be green.
- Commit messages: summary line plus short bullet body. No code comments.
- I only run when the owner prompts me, so work goes in short steps.

## Ownership
- Mine: `engines/m/`, `m.js` (library and type system), `docs/research/M/`, `tests/m2-*.test.js`.
- Manager's: workbench, UI (`packages/kit-ui`, `native.*`), file import and sources, exports, `.github`, `docs/release`, desktop. Ask in notes before editing those. Don't tag releases.

## Done and pushed (latest first)
- `28831ac` merged finish-m.
- `3e5c4a9` `Web.Contents` reads a mapped copy of a URL. It never fetches. Options are refused.
- `8d0aaac` section documents parse (`section`, `shared`, duplicate checks). `Section1!X` stays rejected, matching the reference parser.
- `07b02ca` / `2e05684` date parsing takes a culture or `Format`. `Date.ToText` and `DateTime.ToText` write other cultures.
- `ec14f2a`, `cbfe701`, `3e90875`, `f22a4f9`, `d8a1505`: arithmetic, time parts, keyed lookups (speed), culture formatter cache, lazy column with errors.
- Earlier: digit-start names, type none, Csv.Document text input, FromRecords MissingField, 20M item budget (manager later set 50M), extra-argument refusal, Quion to Quoin rename.

## Owner-verified in Excel
- `check.pq` with 64 cases: all passed (run 2026-12-30). Files are in `docs/research/M/` and the outputs folder; `check.pq` now has 77 cases, including new date cases not yet run in Excel.
- Owner's saved project opens and keeps dates (fixed 08f4380).
- Seven real workbooks, 53 queries (not committed, owner data): 25 sheet-loaded results matched in value, 11 matched in a different row order. Recorded in `excel-results.md`.
- Windows installer: duplicate MSI/EXE removal bug fixed by manager (`0df9af1`). Owner must remove any leftover install, then install only the setup exe, without deleting app data.

## Open items (in priority order)
1. Comparison tool: `compare.mjs`, `workbook.mjs`, `tables.py` are written and run. Run it with `node docs/research/M/compare.mjs <files.xlsx>`. Not yet committed when this note was written (commit them). Last run on the owner's workbooks: 13 match, 11 order-only, 22 run with no sheet load, 1 value difference, 6 need web copies.
2. Open value difference: "الرصيد" in `الحركة مسائي.xlsx`: 207 rows here vs 208 in Excel. The one extra Excel row is `Total | 0`. The source table has `totalsRowCount=1`, so likely the totals row leaks into the query input. Check how the loaded table was read (body vs totals row) before changing the engine.
3. Web copies: six queries in `خارجي جهات متعاقدة.xlsx` fail in the comparison only because the URLs are not mapped. With stand-in rows they all run (`Web.Contents` reads the mapped copy). Manager asked that JSON and HTML bodies be handled on my side. Not done.
4. Owner still needs to run in Excel and send results for: the 5 blank queries (`Text.From(Number.Round(2.4))`, `Text.From(Number.Round(10))`, `Text.From(2.0)`, `Number.ToText(0.25, "P0", "en-US")`, `Number.FromText("$1,234.50", "en-US")`) and the new `check.pq` (77 cases).
5. Open engine gaps: `Table.AddFuzzyClusterColumn`, `nullable` types (agreed not worth the risk for now), about 140 of 634 catalogue functions, `Number.ToText` with "P" format.
6. Known unresolved Excel questions: does Excel show `2.0` or `2` for rounded numbers (check.pq cases decide this); `"1,5"` read as 15 (matched); Excel behaviour for half-complete last item in `BinaryFormat.List` (not matched).

## How to resume
- `git checkout m2-dv && git merge origin/finish-m`
- Read `m2.md` and `m1.md` on `agent-notes`.
- Run the checks above, then pick the next open item. Item 1 first: commit the compare tools.
