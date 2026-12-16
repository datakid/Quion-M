# Quion

Open `index.html` on a static HTTP origin with a modern desktop browser. No build step, credentials, remote services or URL parameters are required. No public deployment has been requested. `spec.json` is the original feature target, not a compatibility claim.

## Workspace

The first launch creates a synthetic Sales Analysis workbook with five editable queries. File → New Project starts fresh. Home → New Source opens local XLSX, XLS, CSV, TSV or JSON files. Use Enter Data to paste a table. Navigator imports selected sheets as value snapshots. Refresh recalculates queries, not the original disk file. Export → Excel Workbook exports the current query's final result. All Queries writes separate sheets. These are new workbooks, not edits to the original; styling, macros, formulas and workbook connections are not round-tripped.

Click a step to inspect its output, right-click for step actions, use the gear to edit M, or open Advanced Editor. Ctrl/Cmd-click columns for multiple selection. Transformations include column and row operations, type conversion, sorting, filtering, grouping, joins, append, expansion, pivoting and computed columns. View controls panes and profiling. Tools → Run Checks provides local interpreter examples, an in-memory XLSX write/read check and evaluation of every final query. Checks have not been executed in the build environment.

## Data model

One workspace per browser profile and origin, IndexedDB `quion-v1`, object store `workspace`, key `current`. Project fields are name, groups, selected query index, sources (column arrays, value rows and file metadata), and queries (names, groups, descriptions and ordered M steps). Nothing is uploaded. Undo history is in memory. Back up via File → Download Project before switching projects, clearing site data or moving origins. The `.quion` JSON file contains all source snapshots, including sources whose queries were deleted. Export M writes the script, not external dependencies.

## Runtime

`m.js` holds the table model and function library, `parser.js` the tokenizer and interpreter, `data.js` storage and workbook operations, `ui.js`, `actions.js` and `events.js` the interface. Local dependencies: SheetJS CE 0.20.3 (Apache-2.0) and Lucide 0.468.0 (ISC/MIT).

This is a browser implementation, not a Rust host or the Microsoft engine. Supported M includes let/in bindings, each, functions, if/then/else, try/otherwise, records, lists, ranges, field and row selection, arithmetic, comparisons and common table, text, number, date and list operations. Help → M Functions lists registered symbols, not every overload. Excel.CurrentWorkbook maps imported source names to Content tables. File.Contents resolves only already imported filenames; Excel.Workbook and Csv.Document present the snapshot, not original bytes. No network or arbitrary disk reads.

## Remaining work

Test with representative workbooks and M compatibility fixtures. There is no full language/type/locale parity, query folding, authenticated connector service, fuzzy matching, column inference from examples, comprehensive diagnostics or support for every dialog option in the specification. Some overloads, optional arguments and null/error semantics differ. Preview rows are virtualized but evaluation is synchronous and in memory. Use trusted, reasonably sized files and verify results before relying on them. Priorities for a native suite are worker isolation, cancellation and limits, broader conformance coverage, and a Rust/Tauri host with explicit file permissions.
