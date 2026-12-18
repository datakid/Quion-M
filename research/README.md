# Quion research packet R0

Research only. No application code and no scope change. Everything here is evidence for owner decisions; nothing is approved.

| File | What it is |
|---|---|
| `decisions.md` | State of A1-A5 and C1-C8, plus new items R-01 to R-13, each with evidence, options, impact, recommendation |
| `sources.csv` | 96 rows: all 76 plan URLs and 20 research additions, with validation state, evidence grade, edition pin, licence status |
| `formats.csv` | 14 external formats and containers with discovery rule, spec basis, grade and unsupported states |
| `legacy.csv` | 214 rows: 183 M command labels, 20 D/V command groups, storage and export formats with preservation gaps, limits. Disposition is open for every row |
| `fixtures/manifest.json` | 13 provided items with SHA-256 and 17 fixtures requested from the owner, all pending |
| `evidence/` | contrast ratios, GitHub link check, VBA-Docs page counts, Fable claim checks |
| `M/`, `V/`, `D/` | second-pass packets: scope, imports, semantics per language; M grammar (88 rows, precedence ladder, spec-vs-parser notes), 92 parser-run cases, catalogues (M 880, V 7,306, D 392 names) |
| `proof/` | R-proof: synthetic data, 17 M, 15 DAX and 34 VBA cases, result schema and operator steps; no native run |
| `THIRD_PARTY.md` | attribution for derived data |
| `tools/` | `check_links.py` (run `python tools/check_links.py sources.csv > links.csv` on a machine with open network access) and `contrast.py` |

## Evidence grades
A: normative or primary source read, or source code read at a pinned commit. B: primary source named but not read. C: community or secondary. D: nothing found.

## Validation state in sources.csv
`repo-local-verified` 29, `fetched` 3, `fetched-via-child-pages` 1, `linked-from-fetched-page` 3, `seen-in-search-result` 8, `cloned` 1, `unverified` 40 (18 of them Learn or Open Specs primary sources). Fetch dates are stored copies from 2026-11-22 to 2026-12-17; re-check live before the Kit freeze.

## Not done
Native results, tier ranking (needs owner corpora), DAX signatures and most DAX semantics, the other 11 M spec sub-pages, MS-VBAL and MS-CFB reading. See decisions.md R-14 to R-18. No native product was run.
