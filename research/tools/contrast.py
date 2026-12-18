import csv, itertools
tok = {
 "ink":"#14110F","ink2":"#1D1916","ink3":"#2A2521","paper":"#F4EFE6","paper2":"#EAE3D6","paperhi":"#FBF8F2",
 "malachite":"#2FE0A0","malachite_deep":"#0B7A55","daffodil":"#FFB627","daffodil_deep":"#8A5A00",
 "violet":"#6A45FF","violet_soft":"#A594FF","cinnabar":"#F0503C","muted_dark":"#A39A8E","muted_light":"#6B635A",
}
def lin(c):
    c/=255
    return c/12.92 if c<=0.03928 else ((c+0.055)/1.055)**2.4
def lum(h):
    h=h.lstrip("#"); r,g,b=(int(h[i:i+2],16) for i in (0,2,4))
    return 0.2126*lin(r)+0.7152*lin(g)+0.0722*lin(b)
def cr(a,b):
    la,lb=lum(a),lum(b)
    if la<lb: la,lb=lb,la
    return (la+0.05)/(lb+0.05)
themes = {
 "dark": {"bg":tok["ink"],"surface":tok["ink2"],"raised":tok["ink3"],"text":tok["paper"],"muted":tok["muted_dark"]},
 "light":{"bg":tok["paper"],"surface":tok["paperhi"],"raised":tok["paper2"],"text":tok["ink"],"muted":tok["muted_light"]},
}
accent = {
 "m":{"fill":tok["malachite"],"ink":tok["ink"],"text":{"dark":tok["malachite"],"light":tok["malachite_deep"]}},
 "d":{"fill":tok["daffodil"],"ink":tok["ink"],"text":{"dark":tok["daffodil"],"light":tok["daffodil_deep"]}},
 "v":{"fill":tok["violet"],"ink":tok["paper"],"text":{"dark":tok["violet_soft"],"light":tok["violet"]}},
}
rows=[]
def add(theme,app,pair,fg,bg,need):
    r=cr(fg,bg); rows.append([theme,app,pair,fg,bg,round(r,2),need,"pass" if r>=need else "FAIL"])
for t,s in themes.items():
    add(t,"-","text on bg",s["text"],s["bg"],4.5)
    add(t,"-","text on surface",s["text"],s["surface"],4.5)
    add(t,"-","text on raised",s["text"],s["raised"],4.5)
    for k in ("bg","surface","raised"):
        add(t,"-",f"muted on {k}",s["muted"],s[k],4.5)
    add(t,"-","cinnabar on bg",tok["cinnabar"],s["bg"],4.5)
    add(t,"-","cinnabar on surface",tok["cinnabar"],s["surface"],4.5)
    for a,v in accent.items():
        add(t,a,"accent-text on bg",v["text"][t],s["bg"],4.5)
        add(t,a,"accent-text on surface",v["text"][t],s["surface"],4.5)
        add(t,a,"accent-text on raised",v["text"][t],s["raised"],4.5)
        add(t,a,"accent fill vs bg (non-text, 1.4.11)",v["fill"],s["bg"],3.0)
for a,v in accent.items():
    add("both",a,"accent-ink on accent fill",v["ink"],v["fill"],4.5)
with open("contrast.csv","w",newline="") as f:
    w=csv.writer(f); w.writerow(["theme","app","pair","foreground","background","ratio","threshold","result"]); w.writerows(rows)
for r in rows:
    if r[-1]=="FAIL" or "accent" in r[2]: print(r)
