let
    Tests = {
        {"01 bankers rounding", Text.From(Number.Round(2.5))},
        {"02 round half up", Text.From(Number.Round(2.5, 0, RoundingMode.Up))},
        {"03 mod negative", Text.From(Number.Mod(-7, 3))},
        {"04 null plus one", if null + 1 = null then "null" else "value"},
        {"05 list equality", Text.From({1, 2} = {1, 2})},
        {"06 text case compare", Text.From("a" = "A")},
        {"07 end of month", Date.ToText(Date.EndOfMonth(#date(2024, 2, 10)), "yyyy-MM-dd")},
        {"08 add months clamp", Date.ToText(Date.AddMonths(#date(2024, 1, 31), 1), "yyyy-MM-dd")},
        {"09 day of week Monday first", Text.From(Date.DayOfWeek(#date(2024, 1, 7), Day.Monday))},
        {"10 proper case", Text.Proper("hELLO wORLD")},
        {"11 delimiter", Text.BeforeDelimiter("a-b-c", "-", 1)},
        {"12 mode tie", Text.From(List.Mode({1, 3, 3, 5, 5}))},
        {"13 union", Text.Combine(List.Transform(List.Union({{1, 2, 2}, {2, 3}}), Text.From), ",")},
        {"14 try error", (try error "boom")[Error][Message]},
        {"15 pad", Text.PadStart("7", 3, "0")},
        {"16 duration days", Text.From(Duration.Days(#date(2024, 3, 1) - #date(2024, 1, 1)))}
    },
    Result = #table({"Test", "Result"}, Tests)
in
    Result
