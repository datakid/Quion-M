# R0 decisions and owner questions

Status: research findings, not approvals. Each item gives evidence, options, impact, recommendation and the decision needed. Source IDs refer to `sources.csv`; legacy facts to `legacy.csv`. Nothing here changes scope.

## A. State of the carry-over decisions (TRACE.md) after R0

| ID | Research evidence | State |
|---|---|---|
| U1 archive | `quion_plan.zip` holds all 11 Fable files; the three text files equal `fable/` in the handoff byte for byte (SHA-256 in `fixtures/manifest.json`) | evidence ready; owner confirms it is the final archive |
| A1 TypeScript/Vite | no research evidence either way | open |
| A2 audience | none | open |
| A3 licence | neither legacy repo has a LICENSE file (see R-02) | open, blocks redistribution |
| A4 native results | none received | open, blocks every parity gate |
| A5 locked VBA | none | open |
| C7 fonts | Fable board loads Google Fonts remotely (index.html lines 9-11); handoff reader bundles local woff2 with OFL texts (see R-06) | open |
| C8 worker-only | confirmed in code: D runs a worker with a 15 s timer, but startup runs a default summary directly (README) | open |
| C1-C6 | no new evidence beyond R-07, R-08 | open |

## B. New items

### R-01 Archive baseline
Evidence: `quion_plan.zip` (11 files, 44,674 bytes) matches the Fable copies in `quion_plan_fall.zip/fable/` for PLAN.md, README.md, index.html(.txt). It also contains `brand/tokens.css`, five SVGs, `css/board.css`, `js/board.js`, which TRACE.md lists as unavailable.
Options: accept it as the baseline; or supply a later archive.
Impact: unblocks U1, K06 checks and C7 comparison.
Recommendation: accept; record hashes.
Decision needed: is there any later addendum?

### R-02 Licence of the legacy code
Evidence: no LICENSE in quion-M at 389a72c or quion-D at 7472bc5. Bundled: Lucide v0.468.0 header says ISC; CodeMirror 5.65.16 header says MIT; SheetJS bundle contains the string 0.20.3 and no licence text, while the README says Apache-2.0. `xlsx.js` and the Lucide file are byte-identical across both repos.
Options: (a) owner adds LICENSE files and third-party notices; (b) treat legacy code as reference only and copy nothing (AUDIT already says no source copied).
Impact: A3 and any open-source release.
Recommendation: (a) plus keep (b) for engines.
Decision needed: licence, and rights to migrate existing code and assets.

### R-03 Reusing documentation examples as tests
Evidence: Learn Terms of Use (learn.microsoft.com Terms of Use row in sources.csv, ms.date 2025-05-12) allow personal non-commercial use only unless a page carries its own licence. Open Specifications pages carry an IPR notice allowing implementation use and distribution of portions in implementations or documentation (patent notice applies). VBA-Docs is CC BY 4.0 with MIT code samples at cfee1b3. The M and DAX docs repo (MicrosoftDocs/query-docs) was not reachable, so its licence is unverified.
Options: (a) write independent tests from semantics and capture native outputs; (b) attribute and reuse only where a repo licence is confirmed; (c) use doc examples for local, uncommitted conformance runs.
Impact: Fable section 7 and M.md M1 wording ("licensed examples or independently written equivalents").
Update after the second pass: Microsoft publishes MIT-licensed parser and standard-library data (see R-14), which gives an executable syntax oracle and a signature table without copying Learn text.
Recommendation: (a) and (c) now; (b) only after the owner or counsel confirms the query-docs LICENSE.
Decision needed: approve the policy and amend section 7.

### R-04 Edition pinning rule
Evidence: M spec (S002) and landing page carry no edition number, only ms.date, updated_at and a git commit; the spec URL is an index of 12 sub-pages. MS-OVBA publishes revision 14.0 (8/20/2024). All retrievals were stored copies dated 2026-11-22 to 2026-12-17.
Options: pin docs by URL + commit + ms.date + retrieval date; Open Specs by revision; products by owner-supplied build.
Recommendation: adopt; re-fetch live before the Kit freeze.
Decision needed: approve the rule.

### R-05 Contrast failures in the identity tokens (K06)
Evidence (`evidence/contrast.csv`, WCAG 2.x relative luminance):
- Cinnabar #F0503C on light: 3.10 on paper, 3.35 on paper-hi (needs 4.5 for text).
- Light-theme accent text on raised (#EAE3D6): malachite-deep 4.19, violet 4.21.
- Light-theme accent fills against background: malachite 1.49, daffodil 1.53 (3:1 applies only if the fill is the sole indicator of a control or state, which the cut-corner active tab may be).
- All dark-theme pairs and accent-ink on fill pass.
Candidate values that pass on all three light surfaces (proposals): cinnabar text #C6240F, malachite-deep #0A7451, violet text #633DFF.
Options: change tokens; or keep colours and forbid the failing pairings; plus add an outline to light-theme fills.
Recommendation: add light-theme text variants for cinnabar; forbid accent text on raised or darken it.
Decision needed: which option; the owner decides whether the brand colour may change.

### R-06 Fonts
Evidence: the board links Google Fonts. The handoff reader ships `sans.woff2`, `mono.woff2`, `display.woff2` with OFL-Plex.txt (IBM Corp 2019) and OFL-display.txt (Bricolage Grotesque Project Authors 2022). That the woff2 files are those families is not checked.
Recommendation: verify the files' name tables, then bundle locally.
Decision needed: approve local fonts (C7).

### R-07 Third query container: .odc and MS-QDEIF
Evidence: MS-ODCFF 2.7.1.1 says PowerQueryMashupData is HTML-encoded QDEIF XML. MS-QDEFF carries a binary stream; MS-QDEIF is the inner interchange XML. Neither .odc nor QDEIF is in the plan.
Options: in M3 scope; out of scope.
Recommendation: out for now, note in M.md.
Decision needed: in or out.

### R-08 PBIT packaging has no normative source
Evidence: only community posts (S083, S084, S085, grade C) give the part list (DataModelSchema in UTF-16LE, DataMashup, Report/Layout, Connections, DiagramLayout, DiagramState) and say the format keeps changing. A PBIT may carry M in both DataMashup and partition expressions.
Options: require fixtures from at least two Desktop versions before any PBIT claim; or defer PBIT and ship BIM/TMDL first.
Recommendation: first option; browse-only until proven.
Decision needed: fixture versions (A4) and whether D3 may claim PBIT.

### R-09 Dictionary versus the "no COM" boundary
Evidence: VBA.md boundary says no COM and flags CreateObject in the audit; V2 lists an emulated Dictionary. VBA-Docs documents Dictionary and FileSystemObject as objects in the language reference, created through CreateObject.
Options: (a) allowlist Scripting.Dictionary and Collection as named emulated types, reported in preflight; (b) exclude Dictionary.
Recommendation: (a), with coverage rows and a refusal for any other ProgID.
Decision needed: choose.

### R-10 Version universe and documented surface
Evidence: VBA-Docs at cfee1b3 has 5,996 Excel pages (973 object segments; Range 190, WorksheetFunction 339, Application 298, Workbook 208, Worksheet 101) and 1,310 language-reference pages (`evidence/documented-surface.csv`). These are page counts classified by title, not a reconciled catalogue. RESEARCH.md requires indexing every documented member in a defined universe, and no universe is defined for M, DAX or VBA.
Recommendation: define per track: Excel channel and build, Power Query/M version, DAX and compatibility level.
Decision needed: universe per track (ties to A4).

### R-11 Link validation is incomplete
Evidence: of 76 plan URLs, 29 GitHub links verified against clones; 2 fetched, 1 fetched via child pages, 3 linked from fetched pages, 1 seen in search; 40 unverified (18 are Learn or Open Specs primary sources). The fetch tool only opens URLs that surfaced in search or earlier fetches.
Recommendation: run `tools/check_links.py` from a machine with open network access and attach the output.
Decision needed: who runs it.

### R-12 Plan consistency checks (informational)
All 29 TRACE line anchors into Fable PLAN.md land on the cited section. Fable's numbers hold (parser.js 6,121 B + m.js 10,068 B vs 357,796 B icons = 22.1x; engine.js 12,572 B; IndexedDB quion-v1; localStorage quion.workspace.1; 15 s worker). AUDIT line ranges exist at the pinned commits; CALCULATE one-filter-at-a-time, evaluate-before-checkpoint and the 15 s timer were confirmed in code. Other AUDIT behaviour claims were not independently tested.

### R-13 Still required from the owner (nothing received)
Final archive confirmation, licence (R-02), target builds and locales (A4), redacted exports of both `.quion` shapes including a mixed one, and the fixture folders listed in `fixtures/manifest.json`. No native result has been run or claimed.

### R-14 What the second pass produced and what it cannot prove
Evidence: `M/cases.jsonl` runs 56 cases through @microsoft/powerquery-parser 6.1.0 (47 accepted, 9 rejected). `M/catalogue.json` has 880 symbols from Microsoft's vscode-powerquery library file. These are syntax and signature evidence only; the parser does not evaluate, and the library file comes from tooling, not the Learn function reference.
Options: accept both as inputs with the stated limits; or wait for the Learn reference reconciliation.
Recommendation: accept; require the M agent to cite the case ID and to reconcile the library against Learn before any coverage claim.
Decision needed: accept.

### R-15 Attribution obligations
Evidence: THIRD_PARTY.md. VBA-Docs-derived data needs CC BY 4.0 attribution; MIT sources need their notice; DaxStudio is Ms-RL and must not be copied.
Recommendation: carry THIRD_PARTY.md into the repo with the data.
Decision needed: none unless the repo licence conflicts (R-02).

### R-16 Gaps that block gates
- D1: only 4 Learn pages read (KEEPFILTERS, operators, TOPN, queries); D catalogue is names only; semantics DX-01, 02, 04, 07, 08, 09 remain hypotheses.
- M0: consolidated grammar now read; remaining spec sub-pages (types, values, evaluation) unread.
- M1/V0/V1: tiers need the owner corpora (M-06, V-01).
- V0: MS-VBAL, MS-CFB, OVBA compression text not re-read; encoding and record rules are corroborated by oletools only.
- All parity gates: no native results (A4). `proof/` is ready to run.

### R-17 Spec versus reference parser (M0)
Evidence: M/spec-vs-parser.md. The parser rejects `Section1!A` and `#!"abc"`, which the consolidated grammar lists; `??` has a token but no production; binary-operator productions are right-recursive text while the parser groups left.
Options: follow the spec text; follow the parser; decide per construct after native capture (proof M16, M17).
Recommendation: syntax from the spec, grouping from native capture, `!` and verbatim literals as explicit scope decisions.
Decision needed: scope of `!`, `#!"..."` and `??`.

### R-18 DAX documentation contradicts the legacy engine and itself
Evidence: dax-queries allows many EVALUATE statements; legacy D allows one. TOPN ties extend the result; legacy slices at N. The operator reference and the training module order NOT differently.
Recommendation: D0 follows the documented rules; run proof D14 to settle NOT and record the loser as a documentation defect.
Decision needed: none beyond approving D0 on the documented rules.
