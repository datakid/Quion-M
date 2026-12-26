# Real Excel results

2026-12-26, `check.pq` run by the owner: 36 cases, 34 matched, 2 differed and were changed to match Excel:

- `Binary.Range` with a count past the end returns the bytes there are; no error.
- `Guid.From` rejects braces around 32 digits without dashes.
