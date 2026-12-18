Table.Group(#table(type table [k = nullable text, v = number], {{null, 1}, {"a", 2}, {null, 3}}), {"k"}, {{"s", each List.Sum([v]), type number}})
