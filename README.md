# Quion M — web workbench

Standalone continuation of the root workbench from [datakid/Quion-M 29c3b9e](https://github.com/datakid/Quion-M/tree/29c3b9edc809dbf407703b68fb76768c5fb037fb). This is an independent browser implementation of a subset of Power Query M. No native wrapper, service, deployment or Microsoft affiliation. This project does not update the upstream repository.

## Start

Serve this directory on localhost or HTTPS, for example `python -m http.server 8080`, then visit `http://localhost:8080/index.html`. No app build or package installation. Use a recent desktop browser with module workers and IndexedDB. Opening the HTML via a file URL is not supported. No public URL has been deployed.

- On first use, the Sales Analysis example opens Orders. Select a step to see its preview. Right-click a column, cell, query or step for actions. Use Ctrl/Cmd+K or the search button for commands. Escape stops the main preview. Arrow keys move through a focused preview; Ctrl/Cmd+C copies the active cell. Use the header menu for an entire column.
- Enter applies the current formula. Apply before navigating. Home → Advanced Editor opens the bundled CodeMirror editor. Insert function searches runtime registrations. Format is deliberately limited to simple comment-free let expressions. The diagnostic button jumps within the current source. Done commits drafts even when preview fails. Undo keeps up to 20 checkpoints in memory.
- File → Download Project or Ctrl/Cmd+S saves the workbook as JSON `.quion`, including local snapshots. Opening a different workbook replaces the current project after confirmation. Reopen a downloaded copy to check it before relying on it. Existing preview v1 and M-only Kit v1 archives can be converted; metadata is not guaranteed to round-trip.
- File → Download Source ZIP fetches all application files, tests, notices and docs listed in `source.js`. No open workbook is archived. If a host blocks static file downloads, export this project from the site editor instead.

## Imports and exports

Use trusted, modest files. File → Import M reviews a standalone expression or named section members before importing. UTF-8 and BOM-marked UTF-16 are supported. Duplicate names are skipped, not rebound. Export M writes the selected query; Export Section writes all query expressions into one Section1 `.pq`. Original file bytes, section attributes, group metadata and comments outside expressions are not preserved. Keep originals.

Import Workbook reads cached worksheet values separately from File → Inspect Workbook Queries. The latter is experimental: it looks for version-zero DataMashup payloads in numbered custom XML parts of XLSX/XLSM and M expressions in PBIT DataModelSchema. ZIP limit 8 MiB compressed, 16 MiB expanded, 512 entries. Not a general container reader, no macro or Excel formula execution. Encryption, some package variants, associations and metadata are not supported. Test on copies.

New Source supports local JSON, CSV/TSV, worksheets and entered data. Delimited files are decoded in chunks as text with a 32 MiB, 100,000 data-row, 500-column and two-million-cell limit. Set column types after import. Sources shows snapshots, can replace rows with pasted data or headers only, and can bind literal File.Contents paths to independent copies. Unbound paths fall back to filenames; parameters and duplicate filenames need manual review. There are no live disk, SQL or network connectors. Exports use the final query, not an intermediate preview. CSV prefixes potential formula text with an apostrophe; this changes the exported string.

## Architecture and storage

`index.html` loads the existing classic JavaScript controllers, `ui.js`, `viewer.js`, `controls.js` and `imports.js`. `parser.js` adapts the query model to `engines/m/index.js`; the page and `worker.js` use the same `m.js` host bindings. Local supporting modules are in `packages/`. Styles load in order: `style.css`, `workbench.css`, `controls.css`. No framework change. See [dependencies](docs/research/THIRD_PARTY.md).

IndexedDB `quion-v1` → `workspace` → `current` stores the project name, groups, selection index, queries with ordered steps and templates, and source snapshots with column names, row arrays and provenance. Storage belongs to the browser profile and origin. It is not shared across domains. Theme uses localStorage `quion-m-theme`. Data, including unused snapshots, may be sensitive. No uploads. The preview cache is in memory, up to eight eligible results keyed by selected step, transitive query code and source identities. Refresh Preview clears it. The worker has an eight-second default timeout and a preview ceiling of 100,000 rows, 500 columns or two million cells. These are not hard memory guarantees.

## Verification and remaining work

Static source and file inventory reviewed. Tests are supplied, not reported as passing. Run `npm test` with Node 22+ and Tools → Run Checks in a browser. For a manual end-to-end check, enter `Region,Amount` with `N,5`, `N,7`, `S,1`, set Amount to number, group Region by Sum of Amount and expect N=12, S=1. Compare with the equivalent M, edit the first step, verify dependent refresh, undo, download and reopen, then compare exported values. Verify keyboard menus, cancellation, local persistence and Source ZIP extraction in the target browsers.

[Acceptance plan](docs/plan/M.md) remains open. No native parity, real workbook sample results, 30-query reference corpus, measured accessibility, fuzz or 500,000 × 20 benchmark evidence. Grammar, strict typing, cultures, binary values, overloads, metadata, lazy errors and library coverage are incomplete. Formula edits preserve templates in common cases, but structural operations and renames may change formatting or scope. No full semantic completion or hover. Step diff supports positional sampling or a single unique key; nested comparisons are shallow. Source remapping uses sample-based types. No OPFS spill, full column virtualization or streaming end-to-end execution. Large imports, inspections, exports and some diagnostics still run on the main thread. Validate with sanitized source files and typed Excel results before relying on calculations.
