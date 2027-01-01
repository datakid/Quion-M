# Real Excel results

2026-12-26, `check.pq` run by the owner: 36 cases, 34 matched, 2 differed and were changed to match Excel:

- `Binary.Range` with a count past the end returns the bytes there are; no error.
- `Guid.From` rejects braces around 32 digits without dashes.

2026-12-28, `check.pq` run by the owner: 56 cases, 52 matched.

- `Binary.Range` with an offset past the end returns empty binary. Changed.
- `Number.FromText("1,5", "en-US")` returns 15. Changed.
- `Table.FromRecords` with null columns and `MissingField.UseNull` takes the first record's fields. Changed.
- `BinaryFormat.List(BinaryFormat.UnsignedInteger16)` on three bytes does not raise at the top level; the value could not be turned into JSON. Not changed.
- Excel gives `2.0` and `3.0` for `Text.From(Number.Round(2.5))` and `Text.From(Number.Round(2.5, 0, RoundingMode.Up))`. Quoin gives `2` and `3`. Not changed.

2026-12-29, `check.pq` run by the owner: all 61 cases matched. The `Text.From(Number.Round(…))` difference above is not one of these cases and is still open.

2026-12-30, the owner reports all 63 `check.pq` cases passed.

2026-12-30, an Arabic workbook from the owner with seven linked queries: all six results Excel had loaded to sheets matched cell for cell (totals rows aside; the seventh is connection-only). The file is not committed.

2026-12-30: the owner reports that the 64-case `check.pq` passed, including counting a column that holds an error.

2027-01-01: seven of the owner's workbooks, 53 queries. All 25 results loaded to sheets had the same values as Excel (14 also in the same order, 11 in a different row order). 22 more run but are not loaded to a sheet. 6 need Web.Contents, which is not supported.
