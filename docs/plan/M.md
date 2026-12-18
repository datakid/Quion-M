# Quion M · Power Query workbench

**Draft · M agent owns Kit first.** Read [Fable §§2–4,7,10–13](fable/PLAN.md), [Kit contract](SHARED.md), [audit](AUDIT.md), [trace and approvals](TRACE.md), [research assignment](RESEARCH.md), [visual rules](fable/index.html.txt). Work in `engines/m` and `apps/m` after K. No new dependencies, changed milestones or scope without approval. One change set per gate; cite tests, give real counts and demo, then stop.

## Ask the owner

Please provide the approved kit tag, original Fable archive, target Excel/Power Query builds and locales; sanitized `.pq` sections and `.m` expressions, XLSX and XLSM with named tables, connection-only queries, groups, parameters, functions and at least one five-query dependency chain; PBIT templates from identified versions; matching XLSX/XLS/CSV/TSV/JSON local inputs, pasted and stub schemas, a legacy M export with dates and unused sources, and 30 permitted real queries with typed outputs. Include expected query inventory and step outputs, not screenshots alone. For M4 agree hardware, memory and time budget. Do not share connection secrets. Ask whether `.txt`, Combine Files and old command parity are required beyond Fable; PBIX remains stretch.

## The import review contract

Opening an inherited workbook should answer: which queries exist, where do they read from, which steps depend on them, and what changed? Workbook values and embedded queries are separate branches in Navigator. Show original container, section, query kind, group where known, references, source locations, unsupported calls and mapping status. A workbook without cached sheets can still contain logic. A sheet without mashup is not an extracted query. An inaccessible source cannot suppress browsing, editing or source export. Do not claim a preview for a step that has not run.

## M0 · language and evaluation

1. From the research grammar inventory build lossless tokens, comments and spans, AST and binder for sections, shared names, nested `let/in`, quoted identifiers, recursion, `each`, closures, optional parameters, literals, selection/projection, operators, types/ascription, metadata, `if`, errors and handlers. Parse sections and single expressions distinctly. Recover for navigation, never execute an invalid tree.
2. Typed values: number, text, logical, null, date, time, datetime, datetimezone, duration, binary, list, record, table, function and type. Track culture explicitly. Implement scope, lazy dependency cells with cycle diagnostics, memoization, error records, `try/otherwise`, deferred field/cell errors and source frames. Separate engine refusal from M errors. Do not coerce through JS truthiness.
3. Worker preflight resolves local symbols before library names, including shadowing and cross-query references. Return diagnostics with exact spans for unknown symbols; reject unresolved dynamic calls when execution cannot be established. Enforce budgets on evaluation and enumeration.

**Gate/demo:** run cited Node spec cases for closure capture, unused errors, record fields, cyclic demand, metadata, type errors and cultures. Point to every failing span including Unicode names. Show preflight catching an unknown function before a run, then cancellation. No unsupported path can be hidden by `try`.

## M1 · library and evidence

- Build complete function inventory first. Rank roughly 150 tier-one functions by corpus frequency, dependency depth and impact, not name recognition. Include Table, List, Text, Number, Date/time families, Record, Splitter, Combiner and local `Csv.Document`, `Json.Document`, `Excel.Workbook`, `Excel.CurrentWorkbook`. Preserve binary-vs-snapshot distinction. Test signatures, optional arguments, nulls, errors, comparers, precision, culture and ordering from licensed examples or independently written equivalents.
- Use fixture handles, not actual disk access; bind a workbook context explicitly. Compare group aggregates, joins, duplicate keys, expansion, pivot, type transformations and split/merge with typed goldens. Separate input errors from unsupported overloads. Propose next ~150 by uncovered corpus use; do not silently bind tier two to M4.

**Gate/demo:** generated `coverage.json` and known differences; run 30 real queries headlessly and match owner goldens. Compare exact schema, types, ordered rows where specified and cell errors. Present discrepancies individually; a refused query is not a passing result.

## M2 · workbench

- Queries/groups on left, formula bar and typed preview center, applied steps on right. Preserve properties, parameters and dependency navigation. Derive steps from scopes and binding spans, not line splitting. A non-final `in` stays explicit. For ambiguous code show navigable source instead of destructive step conversion.
- Apply minimal token edits for UI transformations, preserve unrelated whitespace/comments, validate name collisions, preview affected dependents and support undo. Formula bar and CM6 advanced editor share one revision; completion, hover, signatures, explicit formatter. Save disconnected drafts without evaluation.
- Cache previews by binding identity, transitive dependency revisions, bindings, settings and engine version. Invalidate affected descendants. Display time, row/schema delta and typed value changes; distinguish sampled vs complete and positional vs keyed diff. Drill into errors, profile columns, navigate graph cycles. Do not force unrelated lazy values to generate a trace.

**Gate/demo:** build source → type → group by UI, edit code with comments and quoted names, switch back and compare untouched bytes. Select a prior step, inspect timing and diff, change an upstream parameter, show invalidation and one cached independent branch. Compare equivalent all-code query.

## M3 · existing files and source mapping

1. Standalone `.pq/.m`: detect encoding, preserve raw source and enumerate sections. XLSX/XLSM: inspect package relationships and candidate custom XML, verify DataMashup and MS-QDEFF versions, decode supported payloads, locate formula sections and metadata, associate queries with workbook items without executing macros. PBIT: inspect version and model/partition expressions with D agent; never assume identical packaging. Track missing, encrypted, corrupt and unrecognized parts separately. No guessed extraction path.
2. Shared readers: XLSX/XLS sheets, CSV/TSV quoting and encoding, JSON structured values. Show preview, header/type policy and local provenance. Preserve distinct paths with matching filenames. Discover external source AST references, including parameterized ones. Present one mapping row per source with usage, expected schema and diagnostics. User selects local file, pasted sample or explicit typed stub. Validate columns and types, show substitutions throughout results, leave source text unchanged. No SQL request or refresh; unresolved sources block dependent execution only.
3. Export `.pq`, per-query `.m`, XLSX or CSV results as new files. Show dependency and snapshot limitations; preserve original bytes and expose any lossy conversion. Verify save/reopen and remap behavior.

**Gate/demo:** open a real ≥5-query workbook offline, inspect all queries before mapping. Bind local input, paste a sample and mark a stub; run each supported chain, show exact unsupported spans on the rest. Reopen exported code; compare inventory with Excel. Repeat browse-only tests for XLSM, PBIT and standalone files. First release candidate after M3, not before import is usable.

## M4 · resilience

Stream CSV with chunk boundary tests for quotes, Unicode and line endings. Store large bytes via OPFS, bound preview pages and evict stale caches. Parser property tests and fuzzing for nesting, invalid text, lossless printing and cancellation. Benchmark group and join on 500,000 × 20 against approved budget; verify typed totals, responsiveness, repeated cancellation and no stale output. Demo cancel during each phase then reopen last good revision.

## Boundaries and links

No web database/authenticated connectors, query folding, privacy levels, fuzzy merge, column from examples or original network refresh. Optional Fable ideas: query assertions, workbook diff, timing view, lint for fragile columns/types/Buffer, Markdown docs and deterministic step explanations (no LLM). Distinguish these from required step timing/diff. Escalate conflicts with [legacy target](https://github.com/datakid/quion-M/blob/main/spec.json).

[Repository](https://github.com/datakid/quion-M) · [parser](https://github.com/datakid/quion-M/blob/main/parser.js) · [library](https://github.com/datakid/quion-M/blob/main/m.js) · [files](https://github.com/datakid/quion-M/blob/main/data.js) · [M spec](https://learn.microsoft.com/en-us/powerquery-m/power-query-m-language-specification) · [grammar](https://learn.microsoft.com/en-us/powerquery-m/m-spec-consolidated-grammar) · [library](https://learn.microsoft.com/en-us/powerquery-m/power-query-m-function-reference) · [Excel.Workbook](https://learn.microsoft.com/en-us/powerquery-m/excel-workbook) · [Excel.CurrentWorkbook](https://learn.microsoft.com/en-us/powerquery-m/excel-currentworkbook) · [MS-QDEFF](https://learn.microsoft.com/en-us/openspecs/office_file_formats/ms-qdeff/) · [OOXML](https://ecma-international.org/publications-and-standards/standards/ecma-376/) · [PBIT](https://learn.microsoft.com/en-us/power-bi/create-reports/desktop-templates) · [D metadata partner](DAX.md). Verify actual editions, format details and licences before coding.