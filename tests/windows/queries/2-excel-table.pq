let
    Source = Excel.Workbook(File.Contents("C:\quion-test\book.xlsx"), null, true),
    Sales = Source{[Item="Sales", Kind="Table"]}[Data],
    Typed = Table.TransformColumnTypes(Sales, {{"Region", type text}, {"When", type date}, {"Amount", type number}}),
    Quarter = Table.AddColumn(Typed, "Quarter End", each Date.EndOfQuarter([When]), type date),
    Rounded = Table.AddColumn(Quarter, "Rounded", each Number.Round([Amount]), type number)
in
    Rounded
