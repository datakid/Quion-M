# R-D semantics

Grades: A = Microsoft Learn page read in this pass; D = hypothesis, no source read. Every row still needs a native capture from `../proof/dax/` before Quion may claim it. Sources: learn.microsoft.com dax/keepfilters-function-dax, dax-operator-reference, topn-function-dax, dax-queries (read as search results, grade A at snippet level; edit dates not captured).

## Documented rules
| ID | Rule | Source | Test |
|---|---|---|---|
| DX-03 | CALCULATE filter arguments replace existing filters on the same columns; filters on other columns stay. KEEPFILTERS intersects with the existing filter instead | keepfilters page | D04 |
| DX-05 | All comparison operators except `==` treat BLANK as equal to 0, "", date 1899-12-30 and FALSE. `[Revenue] = 0` is TRUE for 0 or BLANK; `== 0` only for 0 | dax-operator-reference | D06 |
| DX-06 | If the N-th row ties, all tied rows are returned (more than N rows); N <= 0 gives an empty table; TOPN gives no sort order; omitted order is descending | topn page | D07 |
| DQ-01 | A query needs at least one EVALUATE and may contain many; only one DEFINE, before the first EVALUATE | dax-queries | D12 note |
| DQ-02 | DEFINE can hold MEASURE, VAR, TABLE, COLUMN; definitions may reference ones that appear before or after; a query measure overrides a model measure of the same name for that query only | dax-queries | D13 |
| DQ-03 | ORDER BY takes expressions or query columns, ASC default; START AT takes constants (or XMLA @parameters) matching ORDER BY columns one to one, at most as many as ORDER BY | dax-queries | D12 |
| DQ-04 | Sort-by-column in the model does not apply to query results; TOPN does not use the ORDER BY clause to pick rows | dax-queries | D07 |
| DQ-05 | A scalar must be wrapped as `{expr}` or `ROW(...)` to be evaluated as a table | dax-queries | D01 |
| DQ-06 | Query-scoped TABLE and COLUMN definitions are marked internal use only; may raise runtime errors | dax-queries | not tested |
| DO-01 | Precedence: `^`, sign, `* /`, `+ -`, `&`, comparison (`= == < > <= >= <> IN`), NOT; equal precedence left to right; `-2^2` is -4 per the page | dax-operator-reference | D10 |
| DO-02 | Mixed-type comparison (text with number) returns an error; `"1" > 0` is the page example | dax-operator-reference | D11 |

## Conflict between Microsoft pages (new)
The operator reference puts NOT last (unary, below comparison). The training module "Use DAX operators" lists NOT between `* /` and `+ -`. The two orders give different results for `NOT 1 = 1`. Proof case D14 decides it natively; the loser is a documentation bug to record, not a rule.

## Contradiction with the legacy engine
Legacy D accepts one EVALUATE (README, AUDIT D4); DQ-01 says several are valid. Legacy TOPN slices at N; DX-06 says ties extend the result. Legacy CALCULATE narrows one filter at a time; DX-03 says same-column filters replace, with KEEPFILTERS as the intersection form.

## Still hypotheses (grade D)
DX-01 unmatched keys form a blank member (D02); DX-02 implicit CALCULATE for measure references in row context versus bare aggregates (D03); DX-04 USERELATIONSHIP is local to one CALCULATE (D05); DX-07 totals evaluate in their own context (D08); DX-08 ALL(table) removes filters from all its columns (D09); DX-09 DIVIDE by zero gives BLANK or the alternate (D06). Also needed: auto-exist, lineage, expanded tables, time intelligence with a marked date table.
