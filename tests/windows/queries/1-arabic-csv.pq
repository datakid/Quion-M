let
    Source = Csv.Document(File.Contents("C:\quion-test\sales.csv"), [Delimiter=";", Encoding=1256]),
    Promoted = Table.PromoteHeaders(Source, [PromoteAllScalars=true]),
    Typed = Table.TransformColumnTypes(Promoted, {{"المنطقة", type text}, {"الكود", type text}, {"المبلغ", Int64.Type}}),
    Grouped = Table.Group(Typed, {"المنطقة"}, {{"الإجمالي", each List.Sum([المبلغ]), Int64.Type}, {"العدد", each Table.RowCount(_), Int64.Type}})
in
    Grouped
