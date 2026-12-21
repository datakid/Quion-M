# Quion M · next agent handoff

## Starting point

[Upstream snapshot](https://github.com/datakid/Quion-M/tree/ed6aa55150ef063f891cb1b88c886e052cae0cd4) is the comparison base, **not** the finished work. Use the edited workspace or File → Download Source ZIP. The separate workspace `Quion-M.zip` is the unmodified repository archive. Do not commit that archive. Overlay updated files onto a clean branch without deleting paths outside the export. Compare with current main before merging; preserve any later upstream changes. This workspace contains the root M workbench, not a replacement for all upstream directories.

Read [README](../../README.md), [M](M.md), [shared](SHARED.md), [Fable §4](fable/PLAN.md), [trace](TRACE.md), [audit](AUDIT.md) and [research](RESEARCH.md). Historical stack proposals do not override the current no-build requirement. No changes to Kit contracts, storage, migration, source archive format or D/V are authorized.

## Access and inputs

- Terminal with Git and Node 22+, modern browsers including a browser with OPFS, a disposable localhost origin and space for benchmark inputs. No application dependency installation required.
- Owner-approved Excel/Power Query builds, locale, timezone and sanitized files. Request 30 permitted queries with typed native results, a five-query workbook, connection-only XLSX, XLSM, PBIT, PQ/M and linked local snapshots. Include duplicate filenames in distinct directories, groups, parameters, errors, missing inputs, empty data and exported legacy `.quion` copies with dates and unused snapshots. Never request credentials or work in the owner's active browser profile.
- Agree on target hardware, memory, time and cancellation thresholds before measuring. Record missing access as blocked, not passed. Keep raw files, reports, traces, paths and private values out of Git.

## First run

From the repository root, record output, revision and versions:

```sh
git status --short
git rev-parse HEAD
node --version
npm test
python -m http.server 8080 --bind 127.0.0.1
```

Open `/tests/browser.html`, download the report, then run Tools → Run Checks at `/index.html`. Extract the app's Source ZIP into a fresh folder, serve it separately and rerun the checks. Confirm no project records or original files were packaged. Test download/reopen on synthetic workbooks first. In another terminal after obtaining approved fixtures:

```sh
npm run coverage -- /absolute/private/path/cases.json
npm run benchmark
```

`coverage.json` is written in the working directory; move it to private evidence storage. Use README's case format. Include an unused branch referencing `Text.Upper` and a case calling it via an alias. Only the latter should log `Text.Upper/1`. Attempted calls include errors, not proof of success. The Node benchmark does not measure UI responsiveness.

## Ordered plan and exit evidence

1. **M0 — reliability first.** Reproduce any failing tests. Add minimal cases for quoted Unicode spans, shadowing vs `@` recursion, section privacy, metadata on list items, type values, lazy cycles and error frames. Check invalid syntax never executes and `try` cannot mask unsupported overloads or exhausted limits. Extend item accounting into library generators and joins before large tests. Document remaining limits.
2. **M1 — native comparisons.** Freeze target builds. Capture ordered schema, declared types, nulls, cell errors, temporal precision and row order independently. Check Table group/join/expand, List, Record, Text, Number/culture, Date/time, Splitter/Combiner and mapped adapters. Rank missing overloads by actual corpus impact. Record each mismatch with a minimized example and native build. No editing goldens to agree with the evaluator; refusals are not matches.
3. **M2 — editing and accessibility.** Compare untouched comments and CRLF before and after formula edits, renames and undo. Change one source and verify dependent refresh and independent cache retention. Check sampled/keyed diffs, stale worker replies, keyboard-only controls, focus return and both themes. Record browser/version and failures.
4. **M3 — offline import.** Compare workbook query inventory to Excel separately from cached sheets. Never enable macros or original external refresh. Verify section visibility and expression offsets, aliases, path remaps, typed stubs, unsupported payloads, original-file retention, export and reopen. Compare every query in the five-query chain to an approved result or exact refusal. Confirm legacy dates and unused snapshots survive.
5. **M4 — stress.** Use seeded parser and CSV chunk tests, including Unicode and split quotes. Check cancellation during staging, evaluation and retrieval; reopen the last good revision. Measure repeated 500,000 × 20 runs, peak memory, wall time, UI latency and cancelled-to-idle time. Compare with agreed limits. Publish only sanitized summaries with environment, commands, counts and outstanding blockers.

## Copy-paste kickoff prompt

```text
Continue Quion M on a clean local branch using the edited workspace export, not the old upstream ZIP alone. Read docs/plan/M-HANDOFF.md and its linked documents. Compare the export to base ed6aa55150ef063f891cb1b88c886e052cae0cd4 and current main. Preserve unrelated files and any newer work. Do not push or deploy. No code comments. Keep the static HTML/CSS/JS, module workers, Kit interfaces, IndexedDB quion-v1/workspace/current, project and snapshot formats, legacy imports and Source ZIP. No new build, framework, backend or D/V work.

Report available Node, browser, Excel and fixture access. Start with npm test and the existing browser checks. Capture real results before making changes. Follow the ordered M0–M4 plan in the handoff, fixing the smallest reproducible failures first with regression tests. Run approved native comparisons offline only on sanitized copies. Continue independent work if Excel, corpus, hardware thresholds or permissions are missing and list exactly what is blocked. Never hide refusals or equate registry entries or attempted calls with passing support. Update README and provide changed paths, reproducible commands, sanitized evidence, remaining differences and a reviewable patch for the owner. Do not commit private data or generated private reports.
```
