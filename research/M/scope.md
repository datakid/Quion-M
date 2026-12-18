# R-M scope (research packet 1)

Evidence grades: A primary source read or reference implementation run; B source named, not read; C community; D no source, needs native capture.

## Edition
- Language: M spec has no edition number. Pin by learn.microsoft.com URL + git commit dd2daa43 + ms.date 2024-11-14 (updated_at 2026-03-24). The URL is an index of 12 sub-pages (Introduction, Lexical Structure, Basic Concepts, Values, Types, Operators, Let, Conditionals, Functions, Error Handling, Sections, Consolidated Grammar).
- Reference implementation (grade A for syntax, not for evaluation): @microsoft/powerquery-parser 6.1.0, MIT, repo commit 84eb5f6. It reports four deliberate differences from the spec (its specification.md): extra primary-expression matches on `@`, identifier and `(`; identifiers after a period use identifier-part characters; generalized identifiers accept quoted forms; try-otherwise and try-catch kept as separate nodes. Its 6.1.0 node set also contains NullCoalescingExpression and CatchExpression; whether the consolidated grammar page lists `??` and `catch` was not checked (the page could not be fetched).
- Library: 880 symbols (685 functions, 195 values/types/constants) from the standard library JSON in microsoft/vscode-powerquery commit eddbcebd, MIT, en-US. Source of the file is Microsoft tooling, not the Learn function reference, so it must be reconciled against the Learn reference before anyone claims it is the documented universe (RESEARCH.md reconcile rule).

## Universe and exclusions
In: language, standard library symbols with no external access. Out (M boundary): data-source functions (`isDataSource` true in the catalogue), query folding, privacy levels, fuzzy merge, column from examples, refresh.

## Files
- `grammar.csv`: 57 syntactic node kinds + 31 keywords from the reference parser, mapped to spec sections, with example IDs.
- `precedence.csv`, `spec-vs-parser.md`: precedence ladder from the consolidated grammar and the spec/parser differences.
- `cases.jsonl`: 92 cases (56 first pass + 36 spec-derived); the first 56 were run through the reference parser (47 accepted, 9 rejected, 0 differing from the author expectation). Spans are UTF-16 code units from 0 (the parser reports codeUnit, line, lineCodeUnit). evidenceState says reference-parser-observed. These are parse cases only.
- `catalogue.json`: 880 rows with signatures from parameter data. Null, error, culture and context rules are not in the source and say so. Tiers are unranked because no corpus exists yet (the owner 30 queries). Do not rank by name recognition.
- `catalogue-families.json`: counts per family (Table 115, List 72, Date 58, Number 49, Text 42, DateTime 26, Value 26, Type 25, BinaryFormat 22, Binary 19, Record 18, Cube 16 ...). Cube and data-source families will be mostly out of scope.

## Open
Consolidated grammar read (spec-vs-parser.md, precedence.csv); the other 11 spec sub-pages not read; library reconciliation against Learn; corpus for tiers; every evaluation rule (see semantics.md).
