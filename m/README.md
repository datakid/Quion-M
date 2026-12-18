# Quion Kit and Quion M — experimental preview

Serve this directory on localhost or HTTPS and open `index.html` in a current desktop browser with module workers. No build step or URL parameters. No deployment or public URL. This is an independent implementation for Power Query M, not affiliated with Microsoft. It is not an update to the upstream GitHub checkout or a drop-in replacement for its browser app.

## Use

A synthetic Retail Analytics example runs at startup. Inspect Sales Overview, click Filtered, then Run query. Select Sales by Region and run it. Change MinimumSale and run Large Orders. Check looks at syntax and names; it does not certify executability or accuracy. Ctrl/Cmd K opens the command palette; Ctrl/Cmd Enter runs; Escape cancels. The project name opens the project menu. The applied steps plus button appends a small set of transformations to simple let expressions. Renaming does not rewrite references. Undo history is per editor session. View sorting and filtering do not change exports. CSV/TSV output prefixes formula-like strings with an apostrophe and writes null as empty text.

Use trusted small inputs. Open UTF-8 single M expressions (.m or .pq), CSV/TSV with unique headers and text values, or flat JSON record arrays. Imported code is checked, not automatically evaluated. No remote connectors. Input and archive cap 8 MiB, 100 queries, imported tables up to 50,000 rows and 100 columns. Save early: a project with several inputs may exceed the archive cap even if individual sources fit.

## Storage and components

In memory only. Save downloads a new `.quion` file containing ALL snapshots and expressions, including invalid drafts. Reopen the download to verify it before closing. No autosave, uploads, telemetry, credentials, legacy browser storage access or database. A download request does not confirm a successful disk write. The preview codec uses an uncompressed ZIP, `manifest.json` (format `quion-preview`, schemaVersion 1, engineVersion 0.1, project id/name/active and ordered query id/name/group/path entries) plus `queries/<id>.m` or `.json`. Only this writer's format is targeted, not legacy JSON or other ZIP producers.

- `packages/kit-ui`: icons, theme styles and windowed grid. Column badges infer from up to 200 rows, not engine schema.
- `packages/kit-editor`: textarea, highlighting and local undo. Not CodeMirror. Edits normalize line endings.
- `packages/kit-runtime`: one module worker per request, revision checks, termination, 8-second timer.
- `packages/kit-io`: file import, download, snapshot validation and preview archive codec.
- `engines/m`: JavaScript expression parser, scope walk, demand-driven bindings and partial function library. `apps/m`: worker adapter, workbench, sample and checks.

## Evidence and limits

Help → Run local checks runs 21 synthetic checks on demand, including worker evaluations, project round trip, corrupt input refusal and cancellation. They were written but not executed in this authoring session. No browser, performance, native Excel comparison or release gate is certified. Help → View M symbols lists registrations only. No coverage claim.

Do not use for production calculations. Partial expression grammar and overloads; JavaScript numeric, ordering, type, record, error and null semantics differ from M. No section parser, robust source mapping, date/time or culture system, complete type checking, persistent dependency cache or comprehensive error spans. In-memory evaluation and main-thread file parsing are not hardened against resource exhaustion. No Excel value reader, workbook mashup extraction, PBIT, legacy migration, OPFS, native host or suite. The upstream legacy app has features absent here. Keep originals.

Next: review [Kit](https://github.com/datakid/Quion-M/blob/main/quion%20plan%20fall/SHARED.md), [M](https://github.com/datakid/Quion-M/blob/main/quion%20plan%20fall/M.md) and [open decisions](https://github.com/datakid/Quion-M/blob/main/research/decisions.md). Confirm licensing and toolchain before redistribution. Establish typed Kit contracts, CI, migration fixtures and cancellation/grid benchmarks before freezing interfaces. Compare M against licensed native typed outputs, then implement workbook inspection and binding with verified fixtures. No compatibility promise for preview files.

Brand mark from `quion plan/brand/quion-m.svg` and bundled display, mono and sans fonts from `quion plan fall/fonts` in the supplied datakid/Quion-M repository. Font notices in `brand/OFL-*.txt`.
