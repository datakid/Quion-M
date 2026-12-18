# R-D scope (research packet 3)

Per Fable and RESEARCH.md, no complete public formal DAX grammar is assumed.

## What exists
- Lexical grammar: TabularEditor/TabularEditor `DAXLexer.g4` at commit 4e050d2, MIT (512 lines, case-insensitive via a custom char stream). It defines comments `//`, `--` and `/* */`, whitespace, 413 token rules of which 392 are keyword-channel tokens (23 statement keywords such as DEFINE, EVALUATE, ORDER, BY, START, AT, VAR, RETURN, plus function and type names), and operators including `&&`, `||`, `<>`, `<=`, `>=`, `=>`, `:`. It contains newer names (OFFSET, WINDOW, INDEX, RANK, EVALUATEANDLOG), so it is recent. Grade B: a third-party lexer, not Microsoft's.
- `catalogue-names.json`: 392 names only. No signatures, overloads or semantics; the 369 non-keyword tokens include type names (INT64, DECIMAL, ANYREF, SCALAR), so the split is lexer-level, not documentation-level.
- DaxStudio is Ms-RL; use as reference only, copy nothing.

## Query language facts read (Learn, grade A)
EVALUATE required and repeatable; one DEFINE (MEASURE, VAR, TABLE, COLUMN) before the first EVALUATE with forward references allowed; ORDER BY ASC default; START AT constants only; table constructors `{}` and ROW for scalars. See semantics.md DQ-01 to DQ-06.

## What does not exist here
Most of the Microsoft DAX reference (only the KEEPFILTERS, TOPN, operators and queries pages were read; the docs repo is private), SQLBI articles, any native results. Signatures, argument rules, context effects and the tier-one ranking of about 120 functions cannot be produced honestly from the lexer alone.

## Universe
Not defined: Desktop build, compatibility level, locale and collation (A4).

## Next reading (order)
dax-queries, calculate-function-dax, relationships page, TMSL, TMDL overview, SQLBI context-transition article. Then fill `catalogue.json` with signatures and rules and grade each row.
