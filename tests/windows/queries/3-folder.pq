let
    Source = Folder.Files("C:\quion-test\monthly"),
    Loaded = Table.AddColumn(Source, "Data", each Table.PromoteHeaders(Csv.Document([Content], [Delimiter=","]))),
    Combined = Table.Combine(Loaded[Data]),
    Typed = Table.TransformColumnTypes(Combined, {{"Item", type text}, {"Qty", Int64.Type}}),
    Sorted = Table.Sort(Typed, {{"Item", Order.Ascending}, {"Qty", Order.Ascending}})
in
    Sorted
