export function sample(){
 const products=['Studio Lamp','Desk Shelf','Linen Chair','Oak Desk','Wall Clock','Side Table','Floor Lamp','Wool Rug','Tray Set','Bookcase','Sofa','Planter'],prices=[89,120,249,580,65,180,149,320,48,385,920,42],regions=['North','West','East','South']
 const sources=[{name:'Orders',data:{columns:['Order','Product','Region','Units','Price','Status'],rows:Array.from({length:1440},(_,i)=>{const j=(i*7+Math.floor(i/12)*3)%12;return ['SO-'+(10482+i),products[j],regions[(i+Math.floor(i/7))%4],(i*13+3)%17+1,prices[j],i%9===8?'Pending':'Shipped']})}},{name:'Products',data:{columns:['Product','Price'],rows:products.map((x,i)=>[x,prices[i]])}},{name:'Regions',data:{columns:['Region'],rows:regions.map(x=>[x])}}]
 const queries=[{name:'Sales Overview',code:`let
    Source = Orders,
    Filtered = Table.SelectRows(Source, each [Status] = "Shipped"),
    Cleaned = Table.RemoveColumns(Filtered, {"Status"}),
    Revenue = Table.AddColumn(Cleaned, "Revenue", each [Units] * [Price]),
    Sorted = Table.Sort(Revenue, {{"Order", Order.Descending}})
in
    Sorted`},{name:'Sales by Region',code:`let
    Source = #"Sales Overview",
    Grouped = Table.Group(Source, {"Region"}, {
        {"Sales", each List.Sum([Revenue]), type number},
        {"Orders", each Table.RowCount(_), type number}
    }),
    Sorted = Table.Sort(Grouped, {{"Sales", Order.Descending}})
in
    Sorted`},{name:'Top Products',code:`let
    Source = #"Sales Overview",
    Totals = Table.Group(Source, {"Product"}, {
        {"Total", each List.Sum([Revenue]), type number}
    }),
    Ranked = Table.Sort(Totals, {{"Total", Order.Descending}}),
    Top = Table.FirstN(Ranked, TopCount)
in
    Top`},{name:'Large Orders',code:`let
    Source = #"Sales Overview",
    Filtered = Table.SelectRows(Source, each [Revenue] >= MinimumSale)
in
    Filtered`}]
 const all=[...queries.map(q=>({...q,group:'Queries'})),...sources.map(q=>({...q,group:'Sources'})),...['MinimumSale','TopCount'].map((name,i)=>({name,code:i?'5':'5000',group:'Parameters'}))]
 return {id:'retail',name:'Retail Analytics',active:'q0',queries:all.map((q,i)=>({...q,id:'q'+i}))}
}
