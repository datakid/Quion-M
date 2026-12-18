# R-V imports

| Container | Rule | Grade |
|---|---|---|
| xlsm / xlam | OPC ZIP; the project is a compound file stored as a binary part (commonly xl/vbaProject.bin; confirm the name and relationship type in a fixture) | B |
| xlsb | same VBA part rule expected; confirm | B/D |
| xls | VBA storage inside the workbook compound file | B |
| compound file | MS-CFB: header, FAT, mini FAT, directory entries, streams | B |
| project root storage | VBA storage, PROJECT stream, PROJECTwm, _VBA_PROJECT stream, dir stream, module streams, SRP streams (OVBA 2.2 TOC) | A (TOC) |
| dir stream | compressed with the OVBA container; records in order: project information (SYSKIND 0x0001, LCID 0x0002, LCIDINVOKE 0x0014, CODEPAGE 0x0003, NAME 0x0004, DOCSTRING 0x0005, HELPFILEPATH 0x0006, HELPCONTEXT 0x0007, LIBFLAGS 0x0008, VERSION 0x0009, CONSTANTS 0x000C, COMPATVERSION 0x004A), references, then PROJECTMODULES 0x000F with cookie 0x0013 and one MODULE record per module | ids corroborated by oletools |
| module stream | source starts at MODULEOFFSET; the part before it is the performance cache and is ignored; the rest is an OVBA compressed container | B |
| compression | container byte 0x01, then chunks of up to 4096 decompressed bytes, each with a 2-byte header (size and a signature field), literal and copy tokens in flag-byte groups; verify against MS-OVBA 2.4.1 before implementing | B |

## Encoding
Module text uses the project code page from PROJECTCODEPAGE. Refuse when it is missing or unsupported instead of substituting characters. `.bas/.cls/.frm` exports carry no encoding marker; detect, then confirm with the user.

## States
No project; project present but unreadable; locked or protected (policy A5, do not inspect without authorised export); version value other than 0xFFFF (ignore caches anyway); corrupt dir stream; module with offset past end; duplicate module names that differ in case; form with missing .frx.

## Oracles (RESEARCH.md)
Editor-visible text and exported files are separate oracles; export-only attributes must not be counted as source differences. Needs fixtures V-01, V-02. oletools output may be used as a second opinion in tests, not as the contract.
