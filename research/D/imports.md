# R-D imports

| Source | Rule | Grade |
|---|---|---|
| bim | TMSL JSON: model, tables, columns, measures, relationships, partitions. Contents not yet read from the TMSL reference | B |
| TMDL | folder of text files with relative paths; overview not yet read | B |
| pbit | DataModelSchema (UTF-16LE JSON) per community sources; format reported as changing; fixtures from at least two Desktop versions needed | C |
| xlsx data | typed values only | A |

Rules from the plan to keep: preserve unknown properties as inert content; browsing never needs data; missing data is not zero, BLANK or an empty table; never run a connector.

Compare normalised objects (names, counts, relationship edges) between bim, TMDL and pbit of the same model; fixtures D-01 and D-04.
