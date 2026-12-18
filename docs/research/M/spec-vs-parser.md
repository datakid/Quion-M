# M: consolidated grammar versus the reference parser

Spec source: learn.microsoft.com/en-us/powerquery-m/m-spec-consolidated-grammar, fetched; ms.date 2025-01-29, updated_at 2026-03-31, git commit 35c5232260a9 (query-docs-pr), cache date 2026-11-01. Reference parser: @microsoft/powerquery-parser 6.1.0. Cases are in `cases.jsonl` (ids M-spec-*, 36 cases; 92 lines in total with the first 56).

## Where the spec and the parser disagree (run results)
1. `Section1!A` (section-access-expression, `!`): the spec lists it; the parser stops with UnusedTokensRemainError. Not among the four deviations in the parser's specification.md.
2. `#!"abc"` (verbatim-literal): the spec lists it; the parser raises UnexpectedReadError. Also not listed by the parser authors.

## Spec gaps found
3. `??` is in operator-or-punctuator, but no production on the page uses it; the parser has NullCoalescingExpression (right-nested for `a ?? b ?? c`). The semantics of `??` therefore cannot be taken from the grammar page.
4. Binary-operator productions are written right-recursively (for example `multiplicative-expression - additive-expression`), yet the parser groups every chain to the left (`1 - 2 - 3` as `(1 - 2) - 3`). Grouping must be decided by evaluation rules and a native capture, not by this grammar text. Proof cases M16 and M17 test this natively (`10 - 3 - 2` is 5 if grouped left and 9 if grouped right).
5. `catch` is in the spec (catch-clause) and matches the parser; `(optional a, b) => 1` is rejected by both (RequiredParameterAfterOptionalParameterError).
6. Not tested: the spec restricts lambda parameter and return types to primitive or nullable primitive types, while function types allow general types.

## What agreed
All 20 other valid/invalid spec cases agree: generalized identifiers (leading digit, keyword, spaced), dotted identifiers, `.5` valid, `1.` invalid, hex `0X1F`, text escapes (`""`, `#(tab)`, `#(0001F600)`, `#(#)`), nullable and primitive types including `anynonnull` and `none`, catch with and without a parameter.

## Keyword and operator inventory (spec)
Keywords: and as each else error false if in is let meta not null or otherwise section shared then true try type #binary #date #datetime #datetimezone #duration #infinity #nan #sections #shared #table #time. Operators and punctuators: `, ; = < <= > >= <> + - * / & ( ) [ ] { } @ ? ?? => .. ...`.
Primitive types: any anynonnull binary date datetime datetimezone duration function list logical none null number record table text time type.
Note: `nullable` is not in the keyword list; it is a type-position word.

## Consequence
M0 may use the spec text for syntax, with these four numbered notes handled as explicit decisions: whether to support `!` and `#!"..."`, and how to treat `??`.
