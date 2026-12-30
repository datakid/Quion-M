section Section1;

shared Region = "North" meta [IsParameterQuery=true, Type="Text", IsParameterQueryRequired=true];

shared MinAmount = 5 meta [IsParameterQuery=true, Type="Number", IsParameterQueryRequired=false];

shared #"Sample File" = let
    Source = Folder.Files("C:\Data\monthly"),
    Navigation1 = Source{0}[Content]
in
    Navigation1;

shared Parameter1 = #"Sample File" meta [IsParameterQuery=true, BinaryIdentifier=#"Sample File", Type="Binary", IsParameterQueryRequired=true];

shared #"Transform Sample File" = let
    Source = Csv.Document(Parameter1,[Delimiter=",", Columns=2, Encoding=1252, QuoteStyle=QuoteStyle.None]),
    #"Promoted Headers" = Table.PromoteHeaders(Source, [PromoteAllScalars=true])
in
    #"Promoted Headers";

shared #"Transform File" = let
    Source = (Parameter1) => let
        Source = Csv.Document(Parameter1,[Delimiter=",", Columns=2, Encoding=1252, QuoteStyle=QuoteStyle.None]),
        #"Promoted Headers" = Table.PromoteHeaders(Source, [PromoteAllScalars=true])
    in
        #"Promoted Headers"
in
    Source;

shared Monthly = let
    Source = Folder.Files("C:\Data\monthly"),
    #"Filtered Hidden Files1" = Table.SelectRows(Source, each [Attributes]?[Hidden]? <> true),
    #"Invoke Custom Function1" = Table.AddColumn(#"Filtered Hidden Files1", "Transform File", each #"Transform File"([Content])),
    #"Renamed Columns1" = Table.RenameColumns(#"Invoke Custom Function1", {"Name", "Source.Name"}),
    #"Removed Other Columns1" = Table.SelectColumns(#"Renamed Columns1", {"Source.Name", "Transform File"}),
    #"Expanded Table Column1" = Table.ExpandTableColumn(#"Removed Other Columns1", "Transform File", Table.ColumnNames(#"Transform File"(#"Sample File"))),
    #"Changed Type" = Table.TransformColumnTypes(#"Expanded Table Column1",{{"Source.Name", type text}, {"Item", type text}, {"Qty", Int64.Type}})
in
    #"Changed Type";

shared Sales = let
    Source = Excel.CurrentWorkbook(){[Name="Sales"]}[Content],
    #"Changed Type" = Table.TransformColumnTypes(Source,{{"Region", type text}, {"When", type datetime}, {"Amount", type number}}),
    #"Extracted Date" = Table.TransformColumns(#"Changed Type",{{"When", DateTime.Date, type date}})
in
    #"Extracted Date";

shared Filtered = let
    Source = Table.SelectRows(Sales, each [Region] = Region and [Amount] >= MinAmount),
    #"Added Custom" = Table.AddColumn(Source, "Band", each if [Amount] > 8 then "High" else "Low", type text),
    #"Inserted Year" = Table.AddColumn(#"Added Custom", "Year", each Date.Year([When]), Int64.Type),
    #"Inserted Month Name" = Table.AddColumn(#"Inserted Year", "Month", each Date.MonthName([When]), type text)
in
    #"Inserted Month Name";

shared fnTax = let
    fn = (amount as number, optional rate as nullable number) as number => Number.Round(amount * (rate ?? 0.14), 2),
    typed = Value.ReplaceType(fn, type function (amount as number, optional rate as nullable number) as number meta [Documentation.Name = "Tax"])
in
    typed;

shared Merged = let
    Source = Table.NestedJoin(Sales, {"Region"}, Regions, {"Region"}, "Regions", JoinKind.LeftOuter),
    #"Expanded Regions" = Table.ExpandTableColumn(Source, "Regions", {"Manager"}, {"Manager"}),
    #"Invoked Custom Function" = Table.AddColumn(#"Expanded Regions", "Tax", each fnTax([Amount]), type number),
    #"Sorted Rows" = Table.Sort(#"Invoked Custom Function",{{"Amount", Order.Descending}})
in
    #"Sorted Rows";

shared Regions = let
    Source = Table.FromRows(Json.Document(Binary.Decompress(Binary.FromText("i45W8ssvKslQ0lFyzM0sSlSK1YlWCs4vBYs4JaYUKcXGAgA=", BinaryEncoding.Base64), Compression.Deflate)), let _t = ((type nullable text) meta [Serialized.Text = true]) in type table [Region = _t, Manager = _t])
in
    Source;

shared Totals = let
    Source = Table.Group(Merged, {"Region", "Manager"}, {{"Total", each List.Sum([Amount]), type nullable number}, {"Orders", each Table.RowCount(_), Int64.Type}, {"Rows", each _, type table [Region=nullable text, Amount=nullable number]}}),
    #"Removed Columns" = Table.RemoveColumns(Source,{"Rows"}),
    #"Pivot" = Table.Sort(#"Removed Columns",{{"Total", Order.Descending}, {"Region", Order.Ascending}})
in
    #"Pivot";

