# R-M imports

One row per container. Grade in brackets.

| Container | Rule | Evidence |
|---|---|---|
| xlsx / xlsm | Queries live in a DataMashup element holding base64 of the QDEFF stream. Community answer places it in customXml/item*.xml. Verify on a real workbook before the extractor contract. | binary layout [A], location [C] |
| QDEFF stream | Version = 0 (4 bytes, MUST). Then four fields, each preceded by a 4-byte length: Package Parts, Permissions, Metadata, Permission Bindings. | MS-QDEFF 2.2 fetched [A] |
| Package Parts | An OPC package inside the stream. Expected to hold the query formulas as a section document; not yet read (spec 2.3). | [B] |
| Metadata | Query metadata (groups, load settings, ordering). Spec 2.5 not yet read. | [B] |
| Permission Bindings | A protection field tied to the producing machine. A reader cannot validate it; report it, never treat a mismatch as corruption. | [B] |
| odc | PowerQueryMashupData is HTML-encoded QDEIF XML (MS-QDEIF: Mashup element, items, query, query group, embedded contents). Third container, not in the plan. | MS-ODCFF 2.7.1.1 snippet [A] |
| pbit | Parts reported by community: DataModelSchema (UTF-16LE JSON), DataMashup, Report/Layout, Connections, DiagramLayout, DiagramState. Partition M may also sit inside DataModelSchema. No normative source. | [C] |
| pq / m | Section document or single expression. Parse as separate entry points. | spec Sections page listed [A] |

## Loss report (every import)
List separately: found, absent, unsupported, blocked, unreadable. An unreadable DataMashup is not an empty workbook. A sheet read proves nothing about queries.

## States to test (need fixtures M-01 to M-05)
No DataMashup; DataMashup present with zero queries; truncated length fields; Version not 0; permissions present; permission bindings present; workbook with connections only; workbook with sheets and no queries; two queries with equal names in different groups; queries referencing paths that do not exist.

## Next reading
MS-QDEFF 2.1, 2.3, 2.4, 2.5, 2.6 and MS-QDEIF element tables before any parser contract is frozen.
