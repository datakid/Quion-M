import csv,sys,re,urllib.request,urllib.error,datetime
only=sys.argv[2] if len(sys.argv)>2 else ''
src=sys.argv[1] if len(sys.argv)>1 else 'sources.csv'
rows=list(csv.DictReader(open(src,encoding='utf-8')))
out=csv.writer(sys.stdout)
out.writerow(['id','url','status','final_url','last_modified','ms_date','updated_at','git_commit','checked_at'])
for r in rows:
    u=r['url']
    if only and only not in u: continue
    req=urllib.request.Request(u,headers={'User-Agent':'quion-link-check'})
    try:
        with urllib.request.urlopen(req,timeout=30) as resp:
            body=resp.read(200000).decode('utf-8','replace')
            def meta(n):
                m=re.search(r'name="'+n+r'"\s+content="([^"]*)"',body)
                return m.group(1) if m else ''
            out.writerow([r['id'],u,resp.status,resp.geturl(),resp.headers.get('Last-Modified',''),meta('ms.date'),meta('updated_at'),meta('git_commit_id'),datetime.datetime.now(datetime.timezone.utc).isoformat()])
    except urllib.error.HTTPError as e:
        out.writerow([r['id'],u,e.code,'','','','','',datetime.datetime.now(datetime.timezone.utc).isoformat()])
    except Exception as e:
        out.writerow([r['id'],u,'error:'+type(e).__name__,'','','','','',datetime.datetime.now(datetime.timezone.utc).isoformat()])
