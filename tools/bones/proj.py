# Creek Island projects for Bones: plots from OpenStreetMap, status and floors from Raed's register and named sources.
# In: raw.json (the Overpass answer), bones.json (v2, bones_data.py). Out: bones_proj.json and bones_v3.json (v2 + projects), the file BONES_URL points at.
import json, math
from shapely.geometry import Polygon
from shapely.ops import unary_union
E = json.load(open('raw.json'))['elements']; B = json.load(open('bones.json'))
LAT0, LON0 = 25.20985, 55.34825; MLON, MLAT = 111320 * math.cos(math.radians(LAT0)), 110540
en = lambda lat, lon: ((lon - LON0) * MLON, (lat - LAT0) * MLAT)
def ways(name):
    out = []
    for x in E:
        t = x.get('tags', {})
        if (t.get('name:en') or t.get('name')) == name and x['type'] == 'way' and x.get('geometry'):
            g = [en(p['lat'], p['lon']) for p in x['geometry'] if p]
            if len(g) >= 4: out.append(Polygon(g).buffer(0))
    return out
bl = []
for i, b in enumerate(B['b']):
    r = b[4]; P = Polygon([(r[k], r[k + 1]) for k in range(0, len(r), 2)]).buffer(0); bl.append((i, P, b[0], b[2]))
# Raed's register (Projects.csv, Progress.csv) with floors and tower counts where a named source gives them; None = no source we hold.
# (OpenStreetMap name, name, status, floors, floors source, towers, towers source)
REG = [
 ('17 Icon Bay', '17 Icon Bay', 'built', None, None, None, None),
 ('Address Harbour Point', 'Address Harbour Point', 'built', '55 and 66', 'OpenStreetMap', 2, 'register'),
 ('Creek Crescent', 'Creek Crescent', 'built', None, None, None, None),
 ('Creek Edge', 'Creek Edge', 'built', None, None, None, None),
 ('Creek Gate', 'Creek Gate', 'built', None, None, 2, 'CTBUH'),
 ('Creek Horizon', 'Creek Horizon', 'built', '41 and 33', 'CTBUH', 2, 'Emaar'),
 ('Creek Rise (Creek Heights)', 'Creek Rise', 'built', None, None, 2, 'broker guide'),
 ('Creekside 18', 'Creekside 18', 'built', '37 and 37', 'CTBUH', 2, 'register'),
 ('Dubai Creek Residences North', 'Dubai Creek Residences North', 'built', None, None, 3, 'register'),
 ('Dubai Creek Residences South', 'Dubai Creek Residences South', 'built', None, None, 3, 'register'),
 ('Harbour Gate', 'Harbour Gate', 'built', None, None, None, None),
 ('Harbour Views', 'Harbour Views', 'built', '51 and 51', 'CTBUH', 2, 'Emaar'),
 ('Island Park I', 'Island Park I', 'built', None, None, 1, 'register'),
 ('Island Park II', 'Island Park II', 'built', '10', 'OpenStreetMap', 1, 'register'),
 ('Palace Residences', 'Palace Residences', 'built', '46', 'Emaar', 1, 'Emaar'),
 ('The Cove', 'The Cove', 'built', None, None, 3, 'register'),
 ('The Grand', 'The Grand', 'built', None, None, None, None),
 ('Vida Creek Harbour', 'Vida Creek Harbour', 'hotel', '13', 'OpenStreetMap', 1, 'OpenStreetMap'),
]
out = []; bp = [-1] * len(B['b'])
for osm, name, st, fl, src, nt, ns in REG:
    ps = ways(osm)
    if not ps: print('no geometry', osm); continue
    pg = unary_union(ps).buffer(0)
    A = pg.buffer(3)
    mem = [i for i, P, h, est in bl if A.contains(P.centroid) and bp[i] < 0]
    if pg.area < 6000:   # a building outline, not a plot: draw the plot round its buildings
        pg = unary_union([pg] + [bl[i][1] for i in mem]).convex_hull.buffer(7, join_style=2)
    pg = pg.simplify(1.2)
    k = len(out)
    for i in mem: bp[i] = k
    rp = pg.representative_point()
    ring = list(pg.exterior.coords)[:-1] if pg.geom_type == 'Polygon' else list(pg.convex_hull.exterior.coords)[:-1]
    out.append(dict(n=name, st=st, fl=fl, fs=src, nt=nt, ns=ns, nk='buildings' if name == 'The Cove' else 'towers', b=mem,
                    c=[round(rp.x, 1), round(rp.y, 1)], plot=[round(v, 1) for xy in ring for v in xy]))
# Not placed yet (no plot in OpenStreetMap): Creek Palace, Palace Residences North, The Cove II; the Address and Palace hotels.
# Planned: the Dubai Creek Tower site (OpenStreetMap; works paused).
ct = ways('Dubai Creek Tower')
if ct:
    pg = max(ct, key=lambda g: g.area).simplify(1.5); rp = pg.representative_point()
    out.append(dict(n='Dubai Creek Tower site', st='planned', fl=None, fs=None, nt=None, ns=None, b=[], c=[round(rp.x, 1), round(rp.y, 1)],
                    plot=[round(v, 1) for xy in list(pg.exterior.coords)[:-1] for v in xy]))
json.dump(dict(v=1, src='Raed register (Projects.csv, Progress.csv, 1 Dec 2026); plots OpenStreetMap (ODbL); floors as tagged', p=out, bp=bp),
          open('bones_proj.json', 'w'), separators=(',', ':'))
for k, p in enumerate(out): print(k, p['n'], p['st'], 'bldgs', len(p['b']), 'towers', p['nt'], 'floors', p['fl'], 'plot pts', len(p['plot']) // 2)
print('linked buildings', sum(1 for v in bp if v >= 0))
V = json.load(open('bones.json')); V['v'] = 3; V['p'] = out; V['bp'] = bp
V['psrc'] = 'Raed register (Projects.csv, Progress.csv, 1 Dec 2026); plots OpenStreetMap (ODbL); floors: CTBUH, Emaar, OpenStreetMap as marked'
json.dump(V, open('bones_v3.json', 'w'), separators=(',', ':'))
print('v3 KB', len(json.dumps(V, separators=(',', ':'))) // 1024)
