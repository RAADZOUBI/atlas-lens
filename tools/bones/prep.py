# Creek Island "Bones" geometry: OpenStreetMap (island_osm.json) + the lens's tower data -> island_geo.json
import json, math, re, base64, struct, random
import numpy as np
from shapely.geometry import Polygon, MultiPolygon, LineString, Point, GeometryCollection, box
from shapely.ops import unary_union, polygonize
from shapely.validation import make_valid

C = (-330.0, -470.0); R = 1200.0
D = Point(C).buffer(R, quad_segs=128)
d = json.load(open('island_osm.json'))

def rg(pts): return [(float(a), float(b)) for a, b in pts]
def polys(g):
    if g is None or g.is_empty: return []
    if isinstance(g, Polygon): return [g]
    if isinstance(g, (MultiPolygon, GeometryCollection)): return [p for x in g.geoms for p in polys(x)]
    return []
def area_of(e):
    if e['k'] == 'w':
        p = e['p']
        if len(p) >= 4 and p[0] == p[-1]: return make_valid(Polygon(rg(p)))
        return None
    if e['k'] == 'r':
        outs = [r for r in e['o'] if len(r) >= 4 and r[0] == r[-1]]; ins = [r for r in e['i'] if len(r) >= 4 and r[0] == r[-1]]
        if not outs: return None
        g = unary_union([make_valid(Polygon(rg(r))) for r in outs])
        if ins: g = g.difference(unary_union([make_valid(Polygon(rg(r))) for r in ins]))
        return g
    return None
def num(v):
    if v is None: return None
    m = re.match(r'\s*([0-9]+(?:\.[0-9]+)?)', str(v)); return float(m.group(1)) if m else None

# ---------- land from the coastline (land is on the left of each coastline way) ----------
coast = [LineString(rg(e['p'])) for e in d if e['k'] == 'w' and e['t'].get('natural') == 'coastline' and len(e['p']) >= 2]
segs = []
for ls in coast:
    cs = list(ls.coords); segs += [(a[0], a[1], b[0], b[1]) for a, b in zip(cs[:-1], cs[1:])]
S = np.array(segs)
def is_land(p):
    px, py = p; ax, ay, bx, by = S.T; dx, dy = bx - ax, by - ay
    t = np.clip(((px - ax) * dx + (py - ay) * dy) / np.maximum(dx * dx + dy * dy, 1e-9), 0, 1)
    dist = np.hypot(px - (ax + t * dx), py - (ay + t * dy)); i = int(np.argmin(dist))
    return dx[i] * (py - ay[i]) - dy[i] * (px - ax[i]) > 0
lines = unary_union([unary_union(coast).intersection(D.buffer(8)), LineString(list(D.exterior.coords))])
faces = list(polygonize(lines))
land = []
rnd = random.Random(7)
for f in faces:
    f = f.intersection(D)
    if f.is_empty or f.area < 50: continue
    pts = [f.representative_point().coords[0]]
    minx, miny, maxx, maxy = f.bounds
    while len(pts) < 9:
        q = (rnd.uniform(minx, maxx), rnd.uniform(miny, maxy))
        if f.contains(Point(q)): pts.append(q)
    votes = sum(is_land(p) for p in pts)
    if votes * 2 > len(pts): land.append(f)
land = unary_union(land)
water_polys = [area_of(e) for e in d if e['k'] in 'wr' and (e['t'].get('natural') == 'water' or e['t'].get('waterway') == 'riverbank' or e['t'].get('water'))]
water = unary_union([w for w in water_polys if w is not None and not w.is_empty]).intersection(D) if water_polys else None
if water is not None and not water.is_empty: land = land.difference(water)
land = land.buffer(0)
print('land area km2', round(land.area / 1e6, 3), 'water area km2', round((D.area - land.area) / 1e6, 3), 'faces', len(faces))

# ---------- roads ----------
WID = {'motorway': 26, 'trunk': 22, 'primary': 17, 'secondary': 14, 'tertiary': 11, 'motorway_link': 8, 'trunk_link': 8, 'primary_link': 8,
       'secondary_link': 8, 'tertiary_link': 7.5, 'unclassified': 8, 'residential': 7, 'living_street': 6, 'service': 5, 'construction': 9,
       'track': 4, 'pedestrian': 4.5, 'footway': 2.6, 'path': 2.4, 'cycleway': 2.6, 'steps': 2.4, 'bridleway': 2.4}
CAR = {'motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'motorway_link', 'trunk_link', 'primary_link', 'secondary_link', 'tertiary_link',
       'unclassified', 'residential', 'living_street', 'service', 'construction', 'track'}
car, foot, bridge, plaza, centre = [], [], [], [], []
for e in d:
    t = e['t']; hw = t.get('highway')
    if not hw or hw not in WID or t.get('tunnel') in ('yes', 'building_passage'): continue
    if e['k'] == 'w' and t.get('area') == 'yes':
        g = area_of(e)
        if g is not None: plaza.append(g)
        continue
    if e['k'] != 'w' or len(e['p']) < 2: continue
    ls = LineString(rg(e['p']))
    if not ls.intersects(D): continue
    w = WID[hw]
    if hw in CAR:
        ln = num(t.get('lanes')); wd = num(t.get('width'))
        if wd: w = wd
        elif ln: w = max(w, ln * 3.5 + (2 if hw in ('motorway', 'trunk', 'primary', 'secondary') else 1))
    g = ls.buffer(w / 2, quad_segs=4, cap_style='flat' if hw in CAR else 'round', join_style='round')
    isb = t.get('bridge') not in (None, 'no') or (num(t.get('layer')) or 0) >= 1
    if isb: bridge.append((g, w, hw))
    elif hw in CAR:
        car.append(g)
        if w >= 9: centre.append(ls)
    else: foot.append(g)
CAR_U = unary_union(car).intersection(D); FOOT_U = unary_union(foot + plaza).intersection(D)
road_land = CAR_U.intersection(land); foot_land = FOOT_U.intersection(land).difference(CAR_U)
BR = unary_union([g for g, w, h in bridge]).intersection(D)
bridge_water = BR.difference(land.buffer(-1)) if not BR.is_empty else BR
print('roads km2', round(road_land.area / 1e6, 4), 'foot km2', round(foot_land.area / 1e6, 4), 'bridges', len(bridge))

# ---------- parks and green ----------
GREEN_LEI = {'park', 'garden', 'playground', 'pitch', 'golf_course', 'nature_reserve', 'recreation_ground', 'dog_park'}
GREEN_LU = {'grass', 'meadow', 'recreation_ground', 'village_green', 'forest'}
GREEN_NAT = {'scrub', 'wood', 'grassland', 'wetland'}
gl = []
for e in d:
    t = e['t']
    if t.get('leisure') in GREEN_LEI or t.get('landuse') in GREEN_LU or t.get('natural') in GREEN_NAT:
        g = area_of(e)
        if g is not None: gl.append(g)
GREEN = unary_union(gl).intersection(land).difference(CAR_U.buffer(0.5)) if gl else Polygon()
park_land = GREEN.difference(FOOT_U)
foot_park = GREEN.intersection(FOOT_U)
print('green km2', round(GREEN.area / 1e6, 4))

# ---------- piers ----------
pl = []
for e in d:
    if e['t'].get('man_made') in ('pier', 'quay', 'breakwater', 'groyne'):
        if e['k'] == 'w' and len(e['p']) >= 2:
            p = e['p']
            if p[0] == p[-1] and len(p) >= 4: pl.append(make_valid(Polygon(rg(p))))
            else: pl.append(LineString(rg(p)).buffer(1.8, cap_style='flat'))
PIER = unary_union(pl).intersection(D).difference(land) if pl else Polygon()

# ---------- the lens's Creek Waters towers (twin.js TWT and live.js towerPod) ----------
TWT = [dict(id='cw2', name='Creek Waters 2', e=-31.6, n=-29.3, brg=234, floors=54, ftf=3.35, L=46, W=24, pod=[105, 16, 60, 22.5, -16], crown=11.4, home=[45, [-23, -9, .8, 12]]),
       dict(id='cw1', name='Creek Waters', e=-69.1, n=-89.4, brg=234, floors=50, ftf=3.35, L=44, W=23, pod=[70, 14, 48, 6, -6], crown=10.3, home=None)]
def tw_world(t, X, Z):
    b = math.radians(t['brg']); return (t['e'] + X * math.sin(b - math.pi / 2) + Z * math.sin(b), t['n'] + X * math.cos(b - math.pi / 2) + Z * math.cos(b))
def tw_rect(t, cx, cz, L, W): return Polygon([tw_world(t, cx + sx * L / 2, cz + sz * W / 2) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
HERO = unary_union([tw_rect(t, 0, 0, t['L'], t['W']).buffer(6) for t in TWT] + [tw_rect(t, t['pod'][3], t['pod'][4], t['pod'][0], t['pod'][2]).buffer(3) for t in TWT])

# ---------- buildings ----------
html = open('/home/user/lens/index.html').read(); m = re.search(r'BLD="([^"]+)"', html); raw = base64.b64decode(m.group(1))
BI = struct.unpack('<%dh' % (len(raw) // 2), raw)
BX = [(Point((BI[i] + BI[i + 4]) / 2, (BI[i + 1] + BI[i + 5]) / 2), BI[i + 8]) for i in range(0, len(BI), 9)]
BX = [(p, h) for p, h in BX if D.buffer(50).contains(p)]
items = []
for e in d:
    t = e['t']
    if 'building:part' in t and t.get('building:part') != 'no': kind = 'part'
    elif 'building' in t and t.get('building') != 'no': kind = 'bld'
    else: continue
    g = area_of(e)
    if g is None or g.is_empty or not g.intersects(D): continue
    items.append(dict(g=g.buffer(0), t=t, kind=kind))
parts = [it for it in items if it['kind'] == 'part']
blds = []
for it in items:
    g = it['g']
    if it['kind'] == 'bld' and any(p['g'].intersection(g).area > 0.3 * p['g'].area for p in parts if p['g'].intersects(g)): continue   # parts carry the 3D
    if g.intersection(HERO).area > 0.4 * g.area: continue
    t = it['t']; h = num(t.get('height')); mh = num(t.get('min_height')) or 0.0
    lv = num(t.get('building:levels')); mlv = num(t.get('building:min_level'))
    est = 0
    if h is None and lv: h = lv * 3.4 + 2.0
    if mh == 0 and mlv: mh = mlv * 3.4 + 2.0
    if h is None:
        hs = [bh for p, bh in BX if g.contains(p)]
        if hs: h = float(max(hs)); est = 1
    if h is None:
        a = g.area; bt = t.get('building', 'yes')
        h = 4.0 if bt in ('roof', 'carport', 'kiosk') else 7.5 if bt in ('house', 'detached', 'terrace', 'villa') or a < 300 else 12.0; est = 2
    h = max(h, mh + 2.5)
    g = g.intersection(D)
    for p in polys(g):
        if p.area < 6: continue
        blds.append(dict(ring=[list(p.exterior.coords)] + [list(r.coords) for r in p.interiors], h=round(h, 1), mh=round(mh, 1), est=est,
                         name=t.get('name:en') or t.get('name') or '', bt=t.get('building') or t.get('building:part') or '', roof=t.get('roof:shape', '')))
print('buildings', len(blds), 'estimated heights', sum(1 for b in blds if b['est']), 'named', sum(1 for b in blds if b['name']))

# ---------- trees ----------
BLDG = unary_union([Polygon(b['ring'][0]) for b in blds] + [HERO])
trees = []
for e in d:
    if e['k'] == 'n' and e['t'].get('natural') == 'tree':
        p = Point(e['p'])
        if land.contains(p): trees.append(e['p'])
    if e['k'] == 'w' and e['t'].get('natural') == 'tree_row' and len(e['p']) >= 2:
        ls = LineString(rg(e['p']))
        for s in np.arange(0, ls.length, 7.0): q = ls.interpolate(s); trees.append((q.x, q.y))
blocked = unary_union([CAR_U, FOOT_U, BLDG.buffer(1.5)])
def scatter(area, step, jit, rng):
    out = []
    if area.is_empty: return out
    minx, miny, maxx, maxy = area.bounds
    inner = area.buffer(-1.8)
    for x in np.arange(minx, maxx, step):
        for y in np.arange(miny, maxy, step):
            q = (x + rng.uniform(-jit, jit), y + rng.uniform(-jit, jit))
            if inner.contains(Point(q)) and not blocked.contains(Point(q)): out.append(q)
    return out
rng = random.Random(11)
trees += scatter(park_land, 9.5, 3.2, rng)
street = []
for ls in centre:
    for side in (1, -1):
        try: off = ls.offset_curve(side * 9.5)
        except Exception: continue
        if off.is_empty: continue
        for s in np.arange(4, off.length, 13.0):
            q = off.interpolate(s)
            if land.buffer(-2).contains(q) and not blocked.contains(q): street.append((q.x, q.y))
trees += street
trees = [(round(x, 1), round(y, 1)) for x, y in trees if D.contains(Point(x, y))]
print('trees', len(trees), 'street', len(street))

def enc(g):
    out = []
    for p in polys(g):
        p = p.simplify(0.25)
        if p.area < 2: continue
        out.append([[(round(x, 2), round(y, 2)) for x, y in p.exterior.coords]] + [[(round(x, 2), round(y, 2)) for x, y in r.coords] for r in p.interiors])
    return out
OUT = dict(C=C, R=R, land=enc(land), road=enc(road_land), foot=enc(foot_land.union(foot_park)), park=enc(park_land), pier=enc(PIER),
           bridge=enc(bridge_water), blds=blds, trees=trees,
           towers=[dict(id=t['id'], name=t['name'], e=t['e'], n=t['n'], brg=t['brg'], floors=t['floors'], ftf=t['ftf'], L=t['L'], W=t['W'],
                        pod=t['pod'], crown=t['crown'], home=t['home']) for t in TWT])
json.dump(OUT, open('island_geo.json', 'w'))
print('saved', round(len(json.dumps(OUT)) / 1e6, 2), 'MB')

# ---------- preview ----------
from PIL import Image, ImageDraw
S_ = 0.42; Wd = int(2 * R * S_) + 20
im = Image.new('RGB', (Wd, Wd), (40, 90, 200)); dr = ImageDraw.Draw(im)
def T(x, y): return (10 + (x - C[0] + R) * S_, 10 + (C[1] + R - y) * S_)
def fill(g, col):
    for p in polys(g):
        m = Image.new('L', im.size, 0); md = ImageDraw.Draw(m)
        md.polygon([T(*q) for q in p.exterior.coords], fill=255)
        for r in p.interiors: md.polygon([T(*q) for q in r.coords], fill=0)
        im.paste(Image.new('RGB', im.size, col), (0, 0), m)
fill(land, (235, 233, 228)); fill(park_land, (170, 205, 160)); fill(road_land, (150, 150, 155)); fill(foot_land, (200, 200, 205)); fill(PIER, (120, 120, 120)); fill(bridge_water, (90, 90, 95))
for b in blds:
    v = 255 - min(200, int(b['h'])); col = (255, 90, 90) if b['est'] == 2 else (255, 170, 60) if b['est'] == 1 else (v, v, v - 20)
    dr.polygon([T(*q) for q in b['ring'][0]], fill=col, outline=(0, 0, 0))
for t in TWT:
    dr.polygon([T(*q) for q in tw_rect(t, 0, 0, t['L'], t['W']).exterior.coords], fill=(0, 220, 255))
for x, y in trees: dr.point(T(x, y), fill=(30, 110, 40))
im.save('prev_plan.png')
