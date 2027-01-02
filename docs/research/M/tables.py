import sys,json,zipfile,re,datetime,posixpath,openpyxl,warnings
warnings.filterwarnings('ignore')
from xml.etree import ElementTree as E
path,out=sys.argv[1:3]
z=zipfile.ZipFile(path);tag=lambda e:e.tag.split('}')[-1]
conns={}
if 'xl/connections.xml' in z.namelist():
    for c in E.fromstring(z.read('xl/connections.xml')):
        for d in c:
            m=re.search(r'Location=("[^"]*"|[^;]+)',d.get('connection','')) if tag(d)=='dbPr' else None
            if m:conns[c.get('id')]=m[1].strip('"')
loaded={}
for n in z.namelist():
    if re.match(r'xl/tables/table\d+\.xml$',n):
        rel=posixpath.dirname(n)+'/_rels/'+posixpath.basename(n)+'.rels'
        if rel in z.namelist():
            for r in E.fromstring(z.read(rel)):
                if 'queryTable' in r.get('Type',''):
                    q=posixpath.normpath(posixpath.join('xl/tables',r.get('Target'))) if not r.get('Target').startswith('/') else r.get('Target')[1:]
                    cid=E.fromstring(z.read(q)).get('connectionId')
                    loaded[E.fromstring(z.read(n)).get('displayName')]=conns.get(cid)
def cell(v):
    if isinstance(v,datetime.datetime):return {'$d':v.isoformat(timespec='seconds')}
    if isinstance(v,datetime.date):return {'$d':v.isoformat()+'T00:00:00'}
    if isinstance(v,(datetime.time,datetime.timedelta)):return str(v)
    return None if v=='' else v
wb=openpyxl.load_workbook(path,data_only=True);tables=[]
for ws in wb.worksheets:
    for name,ref in ws.tables.items():
        t=ws.tables[name];rows=[[cell(c.value) for c in r] for r in ws[ref]]
        head=[str(x) for x in rows[0]];body=rows[1:len(rows)-(t.totalsRowCount or 0)]
        tables.append({'name':name,'c':head,'r':[dict(zip(head,r)) for r in body],'query':loaded.get(name)})
json.dump(tables,open(out,'w'),ensure_ascii=False)
