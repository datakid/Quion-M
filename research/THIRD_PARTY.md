# Third-party material used to build this packet

- M/catalogue.json, catalogue-families.json: derived from `server/src/library/standard/standard-enUs.json` in github.com/microsoft/vscode-powerquery, commit eddbcebd, MIT License, Copyright (c) Microsoft Corporation. Fields extracted and renamed; signatures reconstructed from parameter data.
- M/cases.jsonl, grammar.csv: produced by running @microsoft/powerquery-parser 6.1.0 (MIT, Copyright (c) Microsoft Corporation). Node kinds and keyword list read from that package.
- V/catalogue.json: derived from github.com/MicrosoftDocs/VBA-Docs, commit cfee1b35, documentation under Creative Commons Attribution 4.0, code samples under MIT, Copyright (c) Microsoft Corporation. Changes: extracted title, first syntax line and first parameters table; no text bodies copied.
- V/ovba-dir-records.json: record identifiers read from oletools 0.60.2 (BSD licence, Philippe Lagadec) as corroboration; no code copied.
- D/catalogue-names.json, D/scope.md lexer notes: names and token rules read from github.com/TabularEditor/TabularEditor `AntlrGrammars/DAXLexer.g4`, commit 4e050d2, MIT License, Copyright (c) 2025 Tabular Editor ApS. DaxStudio (Ms-RL, commit 1414717) was inspected only; nothing was copied.
- Microsoft Open Specifications (MS-QDEFF, MS-OVBA, MS-ODCFF, MS-QDEIF) are cited under the Open Specifications IPR notice; no text is reproduced beyond field names and short structure descriptions.
