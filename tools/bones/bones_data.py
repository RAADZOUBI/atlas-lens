# Bones data for the lens: Creek Island in detail (world metres, east/north from the lens origin), from island_geo.json
# (OpenStreetMap, ODbL) plus the radar's boxes where OpenStreetMap has no building. Output: bones.json
import json, re, base64, struct, math
from shapely.geometry import Polygon, Point
from shapely.ops import unary_union
from shapely.prepared import prep
G = json.load(open('island_geo.json')); C = G['C']; R = G['R']
D = Point(C).buffer(R, quad_segs=64)
def flat(r): return [round(v, 1) for p in r for v in p]
def polys(key):
    out = []
    for p in G[key]:
        rings = [flat(r[:-1] if r[0] == r[-1] else r) for r in p]
        if len(rings[0]) >= 6: out.append(rings)
    return out
names = []; nidx = {}
def nm(s):
    if not s: return -1
    if s not in nidx: nidx[s] = len(names); names.append(s)
    return nidx[s]
B = []
osm = []
for b in G['blds']:
    rings = [flat(r[:-1] if r[0] == r[-1] else r) for r in b['ring']]
    if len(rings[0]) < 6: continue
    B.append([b['h'], b['mh'], b['est'], nm(b['name'])] + rings)
    osm.append(Polygon(b['ring'][0]).buffer(2.0))
OS = prep(unary_union(osm))
# the radar's boxes (lens BLD) inside the island disc that OpenStreetMap does not have yet
html = open('/home/user/lens/index.html').read(); raw = base64.b64decode(re.search(r'BLD="([^"]+)"', html).group(1))
BI = struct.unpack('<%dh' % (len(raw) // 2), raw)
TWT = [(-31.6, -29.3, 46, 24, 234), (-69.1, -89.4, 44, 23, 234)]
def near_tower(x, y): return any(math.hypot(x - e, y - n) < 70 for e, n, *_ in TWT)
LAND = prep(unary_union([Polygon(p[0], p[1:]) for p in G['land']]))
extra = 0
for i in range(0, len(BI), 9):
    pts = [(BI[i + k], BI[i + k + 1]) for k in range(0, 8, 2)]; h = BI[i + 8]
    P = Polygon(pts); c = P.centroid
    if not D.contains(c) or OS.intersects(P) or near_tower(c.x, c.y) or not LAND.contains(c) or h < 3: continue
    B.append([float(h), 0.0, 3, -1, flat(pts)]); extra += 1
T = [round(v, 1) for p in G['trees'] for v in p]
# non-overlapping ground layers (each drawn at its own height): rest of the land, roads, paths, parks; the disc's water
def U(key): return unary_union([Polygon(p[0], p[1:]) for p in G[key] if len(p[0]) >= 4]).buffer(0)
LANDp = U('land').buffer(.8).intersection(D).buffer(0); ROADp, FOOTp, PARKp = U('road'), U('foot'), U('park')
road = ROADp.intersection(LANDp); foot = FOOTp.intersection(LANDp).difference(ROADp); park = PARKp.intersection(LANDp).difference(ROADp).difference(FOOTp)
rest = LANDp.difference(ROADp).difference(FOOTp).difference(PARKp); water = D.difference(LANDp).buffer(-.4).buffer(.4)
def enc(g, tol=.2):
    gs = [g] if g.geom_type == 'Polygon' else list(getattr(g, 'geoms', []))
    out = []
    for p in gs:
        if p.geom_type != 'Polygon' or p.area < 1: continue
        p = p.simplify(tol)
        if p.is_empty or p.geom_type != 'Polygon': continue
        rings = [flat(list(p.exterior.coords)[:-1])] + [flat(list(r.coords)[:-1]) for r in p.interiors if Polygon(r).area > .5]
        if len(rings[0]) >= 6: out.append(rings)
    return out
GR = dict(rest=enc(rest), road=enc(road), foot=enc(foot), park=enc(park), water=enc(water), pier=polys('pier'), bridge=polys('bridge'))
OUT = dict(v=2, src='OpenStreetMap contributors (ODbL) and the lens radar', C=C, R=R, g=GR, b=B, nm=names, t=T)
s = json.dumps(OUT, separators=(',', ':')); open('bones.json', 'w').write(s)
from collections import Counter
print('buildings', len(B), 'est', Counter(b[2] for b in B), 'radar boxes added', extra, 'trees', len(T) // 2, 'size KB', len(s) // 1024)
print({k: len(v) for k, v in OUT['g'].items()})
