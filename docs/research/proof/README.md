# R-proof: synthetic reference project and operator steps

Purpose: let the owner capture native Excel and Power BI results that the research agent cannot produce. Nothing in this folder has been run in a native product. All data is synthetic and deterministic; `manifest.json` has SHA-256 for every file.

## Safety
Use a new blank workbook or a new blank Power BI file. Run only the files in this folder. Do not open inherited macros. No credentials, connectors or network sources are involved.

## Data (`data/`)
Date (731 rows, 2024-01-01 to 2025-12-31 with a leap day), Product (8), Customer (12, one blank region), Sales (120 rows: three unmatched ProductKey 99, ShipDate blank on every 17th row, Amount blank on every 31st row and 0.00 on every 23rd, ties in Quantity). Import with each column typed explicitly (dates as date, Amount as fixed decimal) and record the types you chose.

## Model for the DAX cases
Relationships: Sales[ProductKey] to Product[ProductKey], Sales[CustomerKey] to Customer[CustomerKey], Sales[OrderDate] to Date[Date] active, Sales[ShipDate] to Date[Date] inactive. All measures are defined inside each query with DEFINE, so no model measures are needed.

## M cases (`m/`, 17 files)
Each file is one expression. Paste into a blank query in the Advanced Editor and capture the result (value, table schema with types, or the error record). Run M06 and M07 under at least two regional settings. M16 and M17 settle operator grouping that the grammar text leaves ambiguous (spec-vs-parser.md note 4); all 17 files pass the reference parser syntax check.

## DAX cases (`dax/`, 15 files)
Run each in the DAX query view, capture column names, types and rows. D10, D11 and D14 may return errors: capture the error text exactly. D14 settles the NOT precedence conflict between two Microsoft pages; D12 uses START AT; D13 checks forward references in DEFINE. Record whether row order was guaranteed by an ORDER BY.

## VBA cases (`vba/QuionPure.bas`, 34 functions)
Import the module into a new .xlsm, run `RunAll`, then copy the QuionResults sheet. Set Option Compare as shipped (none). The module writes TypeName, the value as text, Err.Number and Err.Description per case.

## Recording
One result file per case following `result-schema.json`: typed values, never screenshots or CSV alone; M null, DAX BLANK, VBA Empty and Null, and empty text are distinct. Fill `RESULTS-template.csv` with product, build, compatibility, OS, locale, date system and time zone. Record failures as well as successes, and do not edit a result to make it pass.

## Unresolved
Expected values are intentionally absent. Which Desktop build and Excel channel to use, and the numeric tolerances, are owner decisions (A4, R-10).
