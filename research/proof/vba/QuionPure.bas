Attribute VB_Name = "QuionPure"
Option Explicit

Public Function V01() As Variant
    V01 = CInt(2.5)
End Function

Public Function V02() As Variant
    V02 = CInt(3.5)
End Function

Public Function V03() As Variant
    V03 = CInt(-2.5)
End Function

Public Function V04() As Variant
    V04 = Int(-2.5)
End Function

Public Function V05() As Variant
    V05 = Fix(-2.5)
End Function

Public Function V06() As Variant
    V06 = -7 Mod 3
End Function

Public Function V07() As Variant
    V07 = 7 Mod -3
End Function

Public Function V08() As Variant
    V08 = 7 \ 2
End Function

Public Function V09() As Variant
    V09 = -7 \ 2
End Function

Public Function V10() As Variant
    V10 = CInt(32768)
End Function

Public Function V11() As Variant
    V11 = CLng("abc")
End Function

Public Function V12() As Variant
    V12 = "a" < "B"
End Function

Public Function V13() As Variant
    V13 = Null + 1
End Function

Public Function V14() As Variant
    V14 = Empty + 1
End Function

Public Function V15() As Variant
    V15 = VarType(Empty)
End Function

Public Function V16() As Variant
    V16 = VarType(Null)
End Function

Public Function V17() As Variant
    V17 = TypeName(1 / 2)
End Function

Public Function V18() As Variant
    V18 = TypeName(1 + 1)
End Function

Public Function V19() As Variant
    V19 = TypeName("10" + 5)
End Function

Public Function V20() As Variant
    V20 = "10" & 5
End Function

Public Function V21() As Variant
    V21 = UBound(Array(1, 2, 3))
End Function

Public Function V22() As Variant
    V22 = LBound(Split("a b c"))
End Function

Public Function V23() As Variant
    V23 = Join(Split("a,b,,c", ","), "|")
End Function

Public Function V24() As Variant
    V24 = Len(Space(3))
End Function

Public Function V25() As Variant
    V25 = StrComp("a", "A", vbTextCompare)
End Function

Public Function V26() As Variant
    V26 = Round(2.5)
End Function

Public Function V27() As Variant
    V27 = Round(0.285, 2)
End Function

Public Function V28() As Variant
    V28 = CDbl("1e3")
End Function

Public Function V29() As Variant
    V29 = Right$("abc", 5)
End Function

Public Function V30() As Variant
    V30 = 1 / 0
End Function

Private Sub Bump(ByRef n As Long)
    n = n + 1
End Sub

Private Function Twice(ByVal n As Long) As Long
    n = n * 2
    Twice = n
End Function

Public Function V31() As Variant
    Dim x As Long
    x = 1
    Bump x
    V31 = x
End Function

Public Function V32() As Variant
    Dim x As Long
    x = 3
    Dim y As Long
    y = Twice(x)
    V32 = x & "," & y
End Function

Public Function V33() As Variant
    Dim x As Long
    On Error Resume Next
    x = 1 / 0
    V33 = Err.Number
End Function

Public Function V34() As Variant
    Dim a() As Long
    ReDim a(1 To 2)
    a(1) = 5
    ReDim Preserve a(1 To 4)
    V34 = UBound(a) & "," & a(1) & "," & a(3)
End Function

Private Sub Record(ByVal ws As Object, ByVal id As String, ByVal v As Variant, ByVal errNo As Long, ByVal errText As String)
    Dim r As Long
    r = ws.Cells(ws.Rows.Count, 1).End(-4162).Row + 1
    ws.Cells(r, 1).Value = id
    If errNo = 0 Then
        ws.Cells(r, 2).Value = TypeName(v)
        ws.Cells(r, 3).Value = "'" & CStr(v)
    Else
        ws.Cells(r, 2).Value = "Error"
        ws.Cells(r, 3).Value = "'"
    End If
    ws.Cells(r, 4).Value = errNo
    ws.Cells(r, 5).Value = errText
End Sub

Public Sub RunAll()
    Dim ws As Object
    Dim v As Variant
    Set ws = ThisWorkbook.Worksheets.Add
    ws.Name = "QuionResults"
    ws.Range("A1:E1").Value = Array("id", "type", "value_text", "err_number", "err_description")
    v = Empty
    Err.Clear
    On Error Resume Next
    v = V01()
    Record ws, "V01", v, Err.Number, Err.Description
    On Error GoTo 0
    v = Empty
    Err.Clear
    On Error Resume Next
    v = V02()
    Record ws, "V02", v, Err.Number, Err.Description
    On Error GoTo 0
    v = Empty
    Err.Clear
    On Error Resume Next
    v = V03()
    Record ws, "V03", v, Err.Number, Err.Description
    On Error GoTo 0
    v = Empty
    Err.Clear
    On Error Resume Next
    v = V04()
    Record ws, "V04", v, Err.Number, Err.Description
    On Error GoTo 0
    v = Empty
    Err.Clear
    On Error Resume Next
    v = V05()
    Record ws, "V05", v, Err.Number, Err.Description
    On Error GoTo 0
    v = Empty
    Err.Clear
    On Error Resume Next
    v = V06()
    Record ws, "V06", v, Err.Number, Err.Description
    On Error GoTo 0
    v = Empty
    Err.Clear
    On Error Resume Next
    v = V07()
    Record ws, "V07", v, Err.Number, Err.Description
    On Error GoTo 0
    v = Empty
    Err.Clear
    On Error Resume Next
    v = V08()
    Record ws, "V08", v, Err.Number, Err.Description
    On Error GoTo 0
    v = Empty
    Err.Clear
    On Error Resume Next
    v = V09()
    Record ws, "V09", v, Err.Number, Err.Description
    On Error GoTo 0
    v = Empty
    Err.Clear
    On Error Resume Next
    v = V10()
    Record ws, "V10", v, Err.Number, Err.Description
    On Error GoTo 0
    v = Empty
    Err.Clear
    On Error Resume Next
    v = V11()
    Record ws, "V11", v, Err.Number, Err.Description
    On Error GoTo 0
    v = Empty
    Err.Clear
    On Error Resume Next
    v = V12()
    Record ws, "V12", v, Err.Number, Err.Description
    On Error GoTo 0
    v = Empty
    Err.Clear
    On Error Resume Next
    v = V13()
    Record ws, "V13", v, Err.Number, Err.Description
    On Error GoTo 0
    v = Empty
    Err.Clear
    On Error Resume Next
    v = V14()
    Record ws, "V14", v, Err.Number, Err.Description
    On Error GoTo 0
    v = Empty
    Err.Clear
    On Error Resume Next
    v = V15()
    Record ws, "V15", v, Err.Number, Err.Description
    On Error GoTo 0
    v = Empty
    Err.Clear
    On Error Resume Next
    v = V16()
    Record ws, "V16", v, Err.Number, Err.Description
    On Error GoTo 0
    v = Empty
    Err.Clear
    On Error Resume Next
    v = V17()
    Record ws, "V17", v, Err.Number, Err.Description
    On Error GoTo 0
    v = Empty
    Err.Clear
    On Error Resume Next
    v = V18()
    Record ws, "V18", v, Err.Number, Err.Description
    On Error GoTo 0
    v = Empty
    Err.Clear
    On Error Resume Next
    v = V19()
    Record ws, "V19", v, Err.Number, Err.Description
    On Error GoTo 0
    v = Empty
    Err.Clear
    On Error Resume Next
    v = V20()
    Record ws, "V20", v, Err.Number, Err.Description
    On Error GoTo 0
    v = Empty
    Err.Clear
    On Error Resume Next
    v = V21()
    Record ws, "V21", v, Err.Number, Err.Description
    On Error GoTo 0
    v = Empty
    Err.Clear
    On Error Resume Next
    v = V22()
    Record ws, "V22", v, Err.Number, Err.Description
    On Error GoTo 0
    v = Empty
    Err.Clear
    On Error Resume Next
    v = V23()
    Record ws, "V23", v, Err.Number, Err.Description
    On Error GoTo 0
    v = Empty
    Err.Clear
    On Error Resume Next
    v = V24()
    Record ws, "V24", v, Err.Number, Err.Description
    On Error GoTo 0
    v = Empty
    Err.Clear
    On Error Resume Next
    v = V25()
    Record ws, "V25", v, Err.Number, Err.Description
    On Error GoTo 0
    v = Empty
    Err.Clear
    On Error Resume Next
    v = V26()
    Record ws, "V26", v, Err.Number, Err.Description
    On Error GoTo 0
    v = Empty
    Err.Clear
    On Error Resume Next
    v = V27()
    Record ws, "V27", v, Err.Number, Err.Description
    On Error GoTo 0
    v = Empty
    Err.Clear
    On Error Resume Next
    v = V28()
    Record ws, "V28", v, Err.Number, Err.Description
    On Error GoTo 0
    v = Empty
    Err.Clear
    On Error Resume Next
    v = V29()
    Record ws, "V29", v, Err.Number, Err.Description
    On Error GoTo 0
    v = Empty
    Err.Clear
    On Error Resume Next
    v = V30()
    Record ws, "V30", v, Err.Number, Err.Description
    On Error GoTo 0
    v = Empty
    Err.Clear
    On Error Resume Next
    v = V31()
    Record ws, "V31", v, Err.Number, Err.Description
    On Error GoTo 0
    v = Empty
    Err.Clear
    On Error Resume Next
    v = V32()
    Record ws, "V32", v, Err.Number, Err.Description
    On Error GoTo 0
    v = Empty
    Err.Clear
    On Error Resume Next
    v = V33()
    Record ws, "V33", v, Err.Number, Err.Description
    On Error GoTo 0
    v = Empty
    Err.Clear
    On Error Resume Next
    v = V34()
    Record ws, "V34", v, Err.Number, Err.Description
    On Error GoTo 0
End Sub
