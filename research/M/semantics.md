# R-M semantics (rules to test, not results)

Source for all rows: the M spec sub-pages named below. Only two statements were read in this pass: M is a mostly pure, higher-order, dynamically typed, partially lazy functional language, and its evaluation model follows spreadsheets (order from dependencies). Everything else is a rule to capture natively. Grade D unless stated. Proof cases are in `../proof/m/`.

| Rule | Spec section | Test | Counterexample to guard | Native capture |
|---|---|---|---|---|
| Record fields are evaluated on demand; an unused failing field does not fail the record | Basic Concepts, Values | M01 vs M02 | legacy parser evaluates fields immediately (AUDIT) | yes |
| let bindings are lazy; an unused failing binding is not evaluated | Let | M03 | evaluating in order | yes |
| try captures an error as a record with Reason, Message, Detail; otherwise replaces the error | Error Handling | M04, M05 | catching engine refusals as M errors | yes |
| Number.FromText depends on culture argument | Values, function reference | M06, M07 | defaulting to the machine culture silently | yes, per locale |
| Date.AddMonths on month end | function reference | M08, M09 | JS Date overflow | yes |
| Sort stability and tie order | function reference | M10 | assuming stable | yes |
| Group and join with null keys | function reference | M11, M12 | treating null as a value in one place and not the other | yes |
| Text equality is ordinal and case-sensitive by default | Operators | M13 | locale-aware compare | yes |
| Aggregates over empty lists | function reference | M14 | returning 0 for Max | yes |
| Null and arithmetic, division by zero | Operators | M15 | JS Infinity or NaN semantics | yes |

Separate three outcomes everywhere: M error value, engine refusal (`Unsupported`), and invalid syntax (parse error with span). `cases.jsonl` covers only the third.
