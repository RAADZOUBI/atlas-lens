import json, math, gzip, base64
LAT0, LON0 = 25.20985, 55.34825
MLON, MLAT = 111320*math.cos(math.radians(LAT0)), 110540
def en(g): return (round((g['lon']-LON0)*MLON,1), round((g['lat']-LAT0)*MLAT,1))
E=json.load(open('raw.json'))['elements']
def pts(w): return [en(g) for g in w.get('geometry',[]) if g]
def join(ways):
    # join open ways into closed rings
    rings=[]; segs=[list(w) for w in ways if len(w)>1]
    while segs:
        cur=segs.pop(0)
        changed=True
        while cur[0]!=cur[-1] and changed:
            changed=False
            for i,s in enumerate(segs):
                if s[0]==cur[-1]: cur+=s[1:]; segs.pop(i); changed=True; break
                if s[-1]==cur[-1]: cur+=s[::-1][1:]; segs.pop(i); changed=True; break
                if s[-1]==cur[0]: cur=s+cur[1:]; segs.pop(i); changed=True; break
                if s[0]==cur[0]: cur=s[::-1]+cur[1:]; segs.pop(i); changed=True; break
        rings.append(cur)
    return rings
KEEP={'height','min_height','building:levels','building:min_level','roof:shape','roof:height','name','name:en','building','building:part',
 'highway','lanes','width','layer','bridge','tunnel','area','footway','service','natural','water','waterway','landuse','leisure','man_made',
 'amenity','place','surface','sport','location','barrier','railway','construction','area:highway','level'}
out=[]
for x in E:
    t={k:v for k,v in x.get('tags',{}).items() if k in KEEP}
    if x['type']=='node':
        out.append({'k':'n','t':t,'p':en(x)}); continue
    if x['type']=='way':
        p=pts(x)
        if len(p)<2: continue
        out.append({'k':'w','t':t,'p':p}); continue
    if x['type']=='relation':
        outer=[pts(m) for m in x.get('members',[]) if m.get('type')=='way' and m.get('role') in ('outer','')]
        inner=[pts(m) for m in x.get('members',[]) if m.get('type')=='way' and m.get('role')=='inner']
        out.append({'k':'r','t':t,'o':join(outer),'i':join(inner)})
s=json.dumps(out,separators=(',',':'))
z=gzip.compress(s.encode(),9); b=base64.b64encode(z).decode()
open('island_osm.json','w').write(s); open('island_osm.b64','w').write(b)
print('items',len(out),'json',len(s),'gz',len(z),'b64',len(b))
