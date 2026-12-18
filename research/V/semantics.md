# R-V semantics (rules to test)

Documented expectations come from VBA-Docs @ cfee1b3; each still needs a native capture from `../proof/vba/QuionPure.bas`.

| Rule | Documented basis | Test |
|---|---|---|
| Mod rounds floating-point operands to integers first; Null gives Null; Empty is 0 | Mod operator page | V06, V07, V13, V14 |
| Int and Fix return Null for Null | Int, Fix page | V04, V05 |
| Round(expression, digits) rounding mode | Round function page names the function; mode not confirmed here | V26, V27 |
| CInt rounding of .5 | CInt page not found under the expected file name; locate it | V01 to V03 |
| Integer overflow and invalid conversion raise run-time errors | error pages | V10, V11 |
| Default string comparison is Binary without Option Compare | Option Compare page | V12, V25 |
| Variant subtype of arithmetic results | Variant docs | V15 to V19 |
| ByRef mutates the caller variable; ByVal does not | procedure docs | V31, V32 |
| Error state after Resume Next | On Error docs | V33, V30 |
| Dynamic arrays, bounds | array docs | V21, V22, V34 |

Run only the supplied module in a new blank workbook. Do not execute inherited macros. Results go to the QuionResults sheet as text plus VarType name, with Err.Number.
