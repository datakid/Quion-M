let
 cases = {
  {"list-modes-0", "docs", () => List.Modes({"A",1,2,3,3,4,5,5}), () => {3,5}},
  {"record-transformfields-1", "docs", () => Record.TransformFields([OrderID=1,CustomerID=1,Item="Fishing rod",Price="100.0"], {"Price", Number.FromText}), () => [OrderID=1,CustomerID=1,Item="Fishing rod",Price=100]},
  {"record-transformfields-2", "docs", () => Record.TransformFields([OrderID="1",CustomerID=1,Item="Fishing rod",Price="100.0"], {{"OrderID", Number.FromText}, {"Price", Number.FromText}}), () => [OrderID=1,CustomerID=1,Item="Fishing rod",Price=100]},
  {"table-positionofany-3", "docs", () => Table.PositionOfAny(Table.FromRecords({[a=2,b=4],[a=1,b=4],[a=2,b=4],[a=1,b=4]}), {[a=2,b=4],[a=6,b=8]}), () => 0},
  {"table-positionofany-4", "docs", () => Table.PositionOfAny(Table.FromRecords({[a=2,b=4],[a=6,b=8],[a=2,b=4],[a=1,b=4]}), {[a=2,b=4],[a=6,b=8]}, Occurrence.All), () => {0,1,2}},
  {"Binary.Range past end", "quion", () => (try Binary.Range(Binary.FromList({1}),0,2))[HasError], () => true},
  {"UInt16 byte order", "quion", () => BinaryFormat.UnsignedInteger16(Binary.FromList({1,0})), () => 256},
  {"little endian", "quion", () => BinaryFormat.ByteOrder(BinaryFormat.UnsignedInteger16, ByteOrder.LittleEndian)(Binary.FromList({1,0})), () => 1},
  {"GUID braces", "quion", () => Guid.From("{05FE1DADC8C24F3BA4C2D194116B4967}"), () => "05fe1dad-c8c2-4f3b-a4c2-d194116b4967"},
  {"Uri.Combine", "quion", () => Uri.Combine("https://a.example/x/", "y?z=1"), () => "https://a.example/x/y?z=1"},
  {"SwitchZone day", "quion", () => DateTimeZone.ToRecord(DateTimeZone.SwitchZone(#datetimezone(2026,12,31,23,30,0,2,0),5,30))[Day], () => 1},
  {"Lines.ToBinary length", "quion", () => Binary.Length(Lines.ToBinary({"a","b"})), () => 6},
  {"ListItem of type list", "quion", () => Type.ListItem(type {number}) = type number, () => true},
  {"record type openness", "quion", () => Type.IsOpenRecord(type [a=number]), () => false},
  {"missing field", "quion", () => (try Record.TransformFields([a=1], {"b", each _}))[HasError], () => true},
  {"Modes order", "quion", () => List.Modes({5,5,3,3}), () => {5,3}},
  {"PositionOfAny none", "quion", () => Table.PositionOfAny(#table({"a"},{{1}}), {[a=9]}), () => -1},
  {"datetimezone-switchzone-0", "docs", () => DateTimeZone.ToRecord(DateTimeZone.SwitchZone(#datetimezone(2010,12,31,11,56,02,7,30),8)), () => DateTimeZone.ToRecord(#datetimezone(2010,12,31,12,26,2,8,0))},
  {"datetimezone-switchzone-1", "docs", () => DateTimeZone.ToRecord(DateTimeZone.SwitchZone(#datetimezone(2010,12,31,11,56,02,7,30),0,-30)), () => DateTimeZone.ToRecord(#datetimezone(2010,12,31,3,56,2,0,-30))},
  {"binaryformat-record-0", "docs", () => BinaryFormat.Record([A=BinaryFormat.UnsignedInteger16, B=BinaryFormat.UnsignedInteger32])(#binary({0x00,0x01,0x00,0x00,0x00,0x02})), () => [A=1,B=2]},
  {"record echoes plain values", "quion", () => BinaryFormat.Record([A=BinaryFormat.Byte, B="x"])(#binary({1})), () => [A=1,B="x"]},
  {"binaryformat-list-0", "docs", () => BinaryFormat.List(BinaryFormat.Byte)(#binary({1,2,3})), () => {1,2,3}},
  {"binaryformat-list-1", "docs", () => BinaryFormat.List(BinaryFormat.Byte, 2)(#binary({1,2,3})), () => {1,2}},
  {"binaryformat-list-2", "docs", () => BinaryFormat.List(BinaryFormat.Byte, (x) => x < 2)(#binary({1,2,3})), () => {1,2}},
  {"list with count prefix", "quion", () => BinaryFormat.List(BinaryFormat.Byte, BinaryFormat.Byte)(#binary({2,7,8,9})), () => {7,8}},
  {"open list inside record", "quion", () => BinaryFormat.Record([a=BinaryFormat.List(BinaryFormat.Byte)])(#binary({1})), () => [a={1}]},
  {"counted lists inside a list", "quion", () => BinaryFormat.List(BinaryFormat.List(BinaryFormat.Byte, BinaryFormat.Byte))(#binary({1,5,2,6,7})), () => {{5},{6,7}}},
  {"field after a variable list", "quion", () => BinaryFormat.Record([a=BinaryFormat.List(BinaryFormat.Byte, BinaryFormat.Byte), b=BinaryFormat.Byte])(#binary({1,5,9}))[b], () => 9}
 },
 rows = List.Transform(cases, each let got = try _{2}() in [Case = _{0}, Source = _{1}, Pass = if got[HasError] then false else got[Value] = _{3}(), Actual = if got[HasError] then got[Error][Message] else got[Value]])
in
 Table.FromRecords(rows)
