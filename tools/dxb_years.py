# Adds each district's yearly DLD deals and median AED/m2 (2018-2026) to src/dxb.js, for Gravity over the years.
# Source: the Atlas Engine's seed_district_gravity_v2 (Raed's Drive; DLD transactions 2007 - 8 Jul 2026).
# python3 tools/dxb_years.py /path/to/seed_district_gravity_v2.json
import json,re,sys
Y=list(range(2018,2027))
seed={a['area']:a for a in json.load(open(sys.argv[1]))}
p='src/dxb.js';s=open(p).read()
assert ',Y:[' not in s,'already added'
TY=[];PY=[]
for y in Y:
    t=num=den=0
    for a in seed.values():
        yd=(a.get('yearly_data') or {}).get(str(y)) or {}
        t+=yd.get('total_transactions',0) or 0
        m=yd.get('median_price_per_sqm');n=yd.get('priced_sample') or 0
        if m is not None and n: num+=m*n;den+=n
    TY.append(t);PY.append(round(num/den) if den else None)
def row(m):
    r=json.loads(m.group(1));a=seed.get(r[0])
    yd=(a or {}).get('yearly_data') or {}
    dl=[(yd.get(str(y)) or {}).get('total_transactions',0) or 0 for y in Y]
    ps=[(lambda v:None if v is None else round(v))((yd.get(str(y)) or {}).get('median_price_per_sqm')) for y in Y]
    return '\n    '+json.dumps(r+[dl,ps],ensure_ascii=False,separators=(', ',': '))
n0=s.count('\n    [')
s=re.sub(r'\n    (\[.*?\])(?=,?\n)',row,s)
s=s.replace('nb:{',f'Y:{json.dumps(Y)},TY:{json.dumps(TY)},PY:{json.dumps(PY)},nb:{{',1)
open(p,'w').write(s);print('rows',n0,'TY',TY,'PY',PY)
