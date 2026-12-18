# R-V scope (research packet 2)

## Editions and universe
- MS-OVBA protocol revision 14.0 (8/20/2024), Open Specifications IPR notice. Format has one version; performance caches are not interoperable and a version of 0xFFFF in _VBA_PROJECT tells consumers to ignore them (OVBA 1.6) [A].
- MS-VBAL (language grammar), MS-CFB, MS-XLS, MS-XLSB: named in the plan; not read in this pass [B].
- Documented surface: MicrosoftDocs/VBA-Docs commit cfee1b3, CC BY 4.0 + MIT. `catalogue.json` has 7,306 rows: 5,996 Excel object-model pages and 1,310 language-reference pages. 5,860 have a syntax line. Kind comes from the page title and is a heuristic (589 language pages are kind other). Parameters come from the first Parameters table. This is documented surface, not an execution subset.
- Not decided: Excel version/channel, bitness, code pages (A4).

## Three catalogues (RESEARCH.md says keep separate)
Language and runtime pages carry category `language`; Excel members carry `excel`. Both are in one file with a category field; split them when the V agent chooses the V3 subset. The V3 subset must come from the 20-workbook corpus, not from the 5,996 pages.

## Items that cut across the plan
- Dictionary, Collection, FileSystemObject, CreateObject, GetObject, Shell and Declare are documented in the language reference (15 rows flagged in the check run). Dictionary is the Scripting.Dictionary COM object created with CreateObject, which collides with the "no COM" boundary (decision R-09).
- Option Compare defaults: a module with no Option Compare uses Binary comparison per the Option Compare page; test V12 depends on it.

## Verified corroboration
`ovba-dir-records.json`: 15 project-level dir record IDs asserted by oletools 0.60.2 (BSD) olevba, which cites MS-OVBA section numbers. Module-level IDs seen in its source: MODULENAME 0x0019, MODULESTREAMNAME 0x001A (reserved 0x0032), MODULEOFFSET 0x0031 (size 4), MODULETYPE 0x0021 or 0x0022, terminator 0x002B, MODULENAMEUNICODE 0x0047. This is corroboration; the spec text is the contract.
