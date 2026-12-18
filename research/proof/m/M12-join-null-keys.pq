Table.Join(#table(type table [k = nullable text, x = number], {{null, 1}, {"a", 2}}), {"k"}, #table(type table [k = nullable text, y = number], {{null, 10}, {"a", 20}}), {"k"}, JoinKind.Inner)
