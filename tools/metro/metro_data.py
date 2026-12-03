#!/usr/bin/env python3
"""The metro for the lens (src/xmetro.js): the real structure, from OpenStreetMap.

In:  Overpass JSON in the current folder, fetched in the Higgsfield sandbox (queries: tools/metro/queries.txt):
       m1  tracks, platforms, stations, station buildings, entrances      m2  route relations (which track is which line)
       m3  the walking network round Creek Harbour (footways, paths, streets; no motorways)
     shapely (pip install --target /home/user/pylib shapely).
Out: metro.json, in lens world metres (east, north of LAT0/LON0, as tools/osm_xray.py), integers; lines delta-encoded.

  tr  track       [line, status, x0, y0, z0, dx, dy, dz, ...]   z: the rail's height in decimetres (viaduct +130, tunnel -150,
                                                                ramps between, about 1 in 20); line 0 Red 1 Green 2 Blue; status 1 = building
  pl  pillars     [x, y, z, bearing]                            z: deck underside, dm; bearing of the track, degrees x10
  st  stations    [x, y, name, lines, status, level, bearing, length, width, walk_m]
                  lines: bits 1 Red 2 Green 4 Blue; level 1 on the viaduct, -1 underground; walk_m along the streets from 4503 (-1: none)
  en  entrances   [x, y, station]
  lm  landmark    [x, y, r, h, station]                         the Blue Line's Emaar Properties station at Creek Harbour
  wa  walk areas  [station, minutes, est, x0, y0, dx, dy, ...]  5 and 10 minutes on foot (80 m a minute) along the streets;
                                                                est 1: a Blue Line station on a building site, streets not mapped yet: a circle of the walk over 1.3
  nm  names
"""
import json, math, os, sys, heapq, collections
sys.path.insert(0, '/home/user/pylib')
from shapely.geometry import MultiLineString, Polygon, MultiPolygon
from shapely.ops import unary_union

LAT0, LON0 = 25.20985, 55.34825
MLON, MLAT = 111320 * math.cos(math.radians(LAT0)), 110540
BOX = (-10000, -5000, 6000, 9000)          # what the X-ray can see from the Creek Harbour stops (as osm_xray.py)
HOME = (-54.8, -17.8)                       # home 4503
WALK_R = 2600                               # walk areas for stations this close to 4503
SPEED = 80.0                                # metres a minute on foot (the lens's own walk times use the same)
Z_VIA, Z_TUN, Z_YARD = 130, -150, 3         # rail height, decimetres
EXTRA = {'Creek': 4}                      # Creek is the Blue Line's interchange (RTA); OSM's Blue track stops short of it
AR2EN = {'دبي فيستيفال سيتي': 'Dubai Festival City', 'إعمار العقارية': 'Emaar Properties', 'سوق السيارات': 'Auto Market'}

def en(la, lo): return ((lo - LON0) * MLON, (la - LAT0) * MLAT)
def inbox(p, m=0): return BOX[0] - m <= p[0] <= BOX[2] + m and BOX[1] - m <= p[1] <= BOX[3] + m
def load(f): return json.load(open(f))['elements'] if os.path.exists(f) else []
def K(p): return (round(p[0], 1), round(p[1], 1))
E1, E2, E3 = load('m1.json'), load('m2.json'), load('m3.json')

names, NI = [], {}
def nm(s):
    if not s: return -1
    if s not in NI: NI[s] = len(names); names.append(s)
    return NI[s]
def enc(pts):
    out, prev = [], None
    for p in pts:
        q = [round(v) for v in p]
        out += q if prev is None else [a - b for a, b in zip(q, prev)]
        prev = q
    return out

# ---- tracks: which line, which level ----
line_of = {}
for r in E2:
    t = r.get('tags', {}); s = (t.get('ref', '') + ' ' + t.get('name', '')).lower()
    ln = 0 if s.startswith('red') else 1 if s.startswith('green') else 2 if s.startswith('blue') else None
    if ln is None: continue
    for m in r.get('members', []):
        if m['type'] == 'way': line_of.setdefault(m['ref'], ln)
ways = []
for e in E1:
    t = e.get('tags', {})
    if e['type'] != 'way': continue
    rw = t.get('railway'); con = rw == 'construction' and t.get('construction') in ('subway', 'light_rail')
    if rw != 'subway' and not con: continue
    P = [en(g['lat'], g['lon']) for g in e.get('geometry', []) if g]
    if len(P) < 2 or not any(inbox(p, 1500) for p in P): continue
    lay = t.get('layer', '0'); lay = int(lay) if lay.lstrip('-').isdigit() else 0
    lvl = Z_TUN if t.get('tunnel') or lay < 0 else Z_VIA if t.get('bridge') in ('yes', 'viaduct') else Z_YARD if t.get('service') in ('yard', 'spur', 'siding') else None
    ways.append({'id': e['id'], 'P': P, 'z': lvl, 'ln': 2 if con else line_of.get(e['id']), 'con': 1 if con else 0})
# tracks outside the route relations (yards, crossovers): the line of the tracks they touch
ends = collections.defaultdict(list)
for i, w in enumerate(ways): ends[K(w['P'][0])].append(i); ends[K(w['P'][-1])].append(i)
for _ in range(60):
    ch = False
    for w in ways:
        if w['ln'] is not None: continue
        for p in (w['P'][0], w['P'][-1]):
            for j in ends[K(p)]:
                if ways[j]['ln'] is not None: w['ln'] = ways[j]['ln']; ch = True; break
            if w['ln'] is not None: break
    if not ch: break
ways = [w for w in ways if w['ln'] is not None]

# chains: ways joined where exactly two meet (switches end a chain)
def chains(ws):
    ends = collections.defaultdict(list)
    for i, w in enumerate(ws): ends[K(w['P'][0])].append(i); ends[K(w['P'][-1])].append(i)
    used, out = set(), []
    for s in range(len(ws)):
        if s in used: continue
        used.add(s); pts = [(p, ws[s]['z']) for p in ws[s]['P']]
        for fwd in (True, False):
            while True:
                end = pts[-1][0] if fwd else pts[0][0]; at = ends[K(end)]
                nb = [j for j in at if j not in used]
                if len(at) != 2 or not nb: break
                j = nb[0]; used.add(j); Q = ws[j]['P']
                if fwd:
                    if K(Q[0]) != K(end): Q = Q[::-1]
                    pts += [(p, ws[j]['z']) for p in Q[1:]]
                else:
                    if K(Q[-1]) != K(end): Q = Q[::-1]
                    pts = [(p, ws[j]['z']) for p in Q[:-1]] + pts
        out.append(pts)
    return out
def resample(pts, step=20.0):
    out = [pts[0]]
    for (a, za), (b, zb) in zip(pts, pts[1:]):
        L = math.dist(a, b); n = max(1, int(L // step))
        for k in range(1, n + 1):
            t = k / n; out.append(((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t), zb if t > .5 else za))
    return out
groups = collections.defaultdict(list)
for w in ways: groups[(w['ln'], w['con'])].append(w)
CH = []                                        # [line, con, [(x, y, ztarget)]]
for (ln, con), ws in groups.items():
    for c in chains(ws): CH.append([ln, con, resample(c)])
# unknown levels (crossovers): from the chain's known points; a chain with none at all sits at yard level
for ch in CH:
    P = ch[2]; known = [i for i, (_, z) in enumerate(P) if z is not None]
    if not known: ch[2] = [(p, Z_YARD) for p, _ in P]; continue
    Q = []
    for i, (p, z) in enumerate(P):
        if z is None:
            a = max([k for k in known if k < i], default=None); b = min([k for k in known if k > i], default=None)
            z = P[a][1] if b is None else P[b][1] if a is None else P[a][1] + (P[b][1] - P[a][1]) * (i - a) / (b - a)
        Q.append((p, z))
    ch[2] = Q
# ramps: each point's height is the mean of its line's targets within R, weighted by distance; 300 m gives about 1 in 20
R = 300.0
grid = collections.defaultdict(list)
for ci, ch in enumerate(CH):
    for (p, z) in ch[2]: grid[(ch[0], int(p[0] // R), int(p[1] // R))].append((p, z))
for ch in CH:
    Z = []
    for (p, z) in ch[2]:
        if z == Z_YARD: Z.append(z); continue
        sw = sz = 0.0; gx, gy = int(p[0] // R), int(p[1] // R)
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                for (q, zq) in grid.get((ch[0], gx + dx, gy + dy), ()):
                    d = math.dist(p, q)
                    if d < R and zq != Z_YARD: w = 1 - d / R; sw += w; sz += w * zq
        Z.append(sz / sw if sw else z)
    ch.append(Z)

def rdp3(P, eps):
    if len(P) < 3: return P
    keep = [False] * len(P); keep[0] = keep[-1] = True; st = [(0, len(P) - 1)]
    while st:
        a, b = st.pop(); A, B = P[a], P[b]; L = math.dist(A[:2], B[:2]) or 1e-9; im, dm = -1, eps
        for i in range(a + 1, b):
            q = P[i]; t = max(0, min(1, ((q[0] - A[0]) * (B[0] - A[0]) + (q[1] - A[1]) * (B[1] - A[1])) / (L * L)))
            d = math.dist(q, [A[k] + (B[k] - A[k]) * t for k in range(3)])
            if d > dm: im, dm = i, d
        if im >= 0: keep[im] = True; st += [(a, im), (im, b)]
    return [p for p, k in zip(P, keep) if k]
out = {'v': 1, 'src': 'OpenStreetMap contributors (ODbL), Overpass, Dec 2026', 'tr': [], 'pl': [], 'st': [], 'en': [], 'lm': [], 'wa': []}
TP = []                                        # every track point: (line, con, x, y, z dm)
for ch in CH:
    P3 = [(p[0], p[1], z / 10) for (p, _), z in zip(ch[2], ch[3])]
    if not any(inbox(p, 600) for p in P3): continue
    for x, y, z in P3: TP.append((ch[0], ch[1], x, y, z * 10))
    S = rdp3(P3, .8)
    out['tr'].append([ch[0], ch[1]] + enc([(x, y, z * 10) for x, y, z in S]))

# ---- pillars: every 30 m under the viaduct, one row for two tracks side by side ----
pg = collections.defaultdict(list)
def near_pl(x, y, r):
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            for q in pg.get((int(x // 50) + dx, int(y // 50) + dy), ()):
                if math.hypot(q[0] - x, q[1] - y) < r: return True
    return False
tg = collections.defaultdict(list)
for t in TP: tg[(t[0], int(t[2] // 20), int(t[3] // 20))].append(t)
for ch in CH:
    P = [(p[0], p[1], z / 10) for (p, _), z in zip(ch[2], ch[3])]; acc, nxt = 0.0, 0.0
    for i in range(1, len(P)):
        a, b = P[i - 1], P[i]; L = math.dist(a[:2], b[:2])
        if L < 1e-3: continue
        ux, uy = (b[0] - a[0]) / L, (b[1] - a[1]) / L
        while nxt <= acc + L:
            t = (nxt - acc) / L; nxt += 30
            x, y, z = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t
            if z < 6 or not inbox((x, y), 300) or near_pl(x, y, 13): continue
            # the other track of the pair: the nearest point of the same line 2.5 to 7 m to the side
            bx, by, bd = x, y, 7.0
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    for q in tg.get((ch[0], int(x // 20) + dx, int(y // 20) + dy), ()):
                        side = abs((q[2] - x) * uy - (q[3] - y) * ux); d = math.hypot(q[2] - x, q[3] - y)
                        if 2.5 < side < 7 and d < bd: bx, by, bd = (x + q[2]) / 2, (y + q[3]) / 2, d
            pg[(int(bx // 50), int(by // 50))].append((bx, by))
            out['pl'].append([round(bx), round(by), round((z - 1.7) * 10), round(math.degrees(math.atan2(ux, uy)) % 360 * 10)])
        acc += L

# ---- stations ----
SN = []
for e in E1:
    t = e.get('tags', {})
    if e['type'] != 'node' or t.get('station') == 'monorail': continue
    metro = t.get('station') == 'subway' or t.get('subway') == 'yes' or 'metro' in (t.get('network', '') + t.get('operator', '')).lower()
    if not metro or (t.get('railway') not in ('station', 'halt', 'construction') and t.get('public_transport') != 'station'): continue
    p = en(e['lat'], e['lon'])
    if not inbox(p, 200): continue
    n = t.get('name:en') or AR2EN.get(t.get('name', '')) or t.get('name', '')
    k = n.lower().replace(' ', '')
    m = next((s for s in SN if s['k'] == k and math.dist(s['p'], p) < 250), None)
    if m: m['p'] = ((m['p'][0] + p[0]) / 2, (m['p'][1] + p[1]) / 2); continue
    SN.append({'k': k, 'n': n, 'p': p})
plats = []
for e in E1:
    t = e.get('tags', {})
    if e['type'] == 'way' and (t.get('railway') == 'platform' or t.get('public_transport') == 'platform'):
        P = [en(g['lat'], g['lon']) for g in e.get('geometry', []) if g]
        if P: plats.append(P)
areas = []
for e in E1:
    t = e.get('tags', {})
    if e['type'] == 'way' and (t.get('railway') == 'station' or t.get('building') == 'train_station' or (t.get('public_transport') == 'station' and 'bus' not in t.get('name', '').lower())):
        P = [en(g['lat'], g['lon']) for g in e.get('geometry', []) if g]
        if len(P) > 3: areas.append(P)
def pca(P):
    cx = sum(p[0] for p in P) / len(P); cy = sum(p[1] for p in P) / len(P)
    sxx = sum((p[0] - cx) ** 2 for p in P); syy = sum((p[1] - cy) ** 2 for p in P); sxy = sum((p[0] - cx) * (p[1] - cy) for p in P)
    a = .5 * math.atan2(2 * sxy, sxx - syy); ux, uy = math.cos(a), math.sin(a)
    al = [(p[0] - cx) * ux + (p[1] - cy) * uy for p in P]; ac = [-(p[0] - cx) * uy + (p[1] - cy) * ux for p in P]
    return (cx + (max(al) + min(al)) / 2 * ux - (max(ac) + min(ac)) / 2 * uy, cy + (max(al) + min(al)) / 2 * uy + (max(ac) + min(ac)) / 2 * ux), (ux, uy), max(al) - min(al), max(ac) - min(ac)
def extent(P, c, u):
    al = [(p[0] - c[0]) * u[0] + (p[1] - c[1]) * u[1] for p in P]; ac = [-(p[0] - c[0]) * u[1] + (p[1] - c[1]) * u[0] for p in P]
    m, n = (max(al) + min(al)) / 2, (max(ac) + min(ac)) / 2
    return (c[0] + m * u[0] - n * u[1], c[1] + m * u[1] + n * u[0]), max(al) - min(al), max(ac) - min(ac)
for s in SN:
    x, y = s['p']; lines = 0; zb, zd = 0, 1e9
    for t in TP:
        d = math.hypot(t[2] - x, t[3] - y)
        if d < 90: lines |= 1 << t[0]
        if d < zd: zd, zb = d, t[4]
    lines |= EXTRA.get(s['n'], 0)
    if not lines: continue
    # the station runs along its track: the direction of the nearest track points of its lines
    ns = sorted((math.hypot(t[2] - x, t[3] - y), t) for t in TP if lines >> t[0] & 1)[:14]
    u = pca([(t[2], t[3]) for _, t in ns])[1] if len(ns) >= 3 else (0, 1)
    P = [q for pl in plats if math.dist(pl[len(pl) // 2], (x, y)) < 160 for q in pl]
    A = [a for a in areas if math.dist(a[0], (x, y)) < 200]
    if len(P) >= 4: (x, y), L, W = extent(P, (x, y), u); L, W = min(max(L + 16, 90), 210), min(max(W + 14, 26), 36)
    elif A: (x, y), L, W = extent(A[0], (x, y), u); L, W = min(max(L, 90), 210), min(max(W, 26), 36)
    else: L, W = 130, 30
    s.update(x=x, y=y, lines=lines, con=1 if not lines & 3 else 0, lvl=1 if zb > 50 else -1 if zb < -50 else 0,
             b=math.degrees(math.atan2(u[0], u[1])) % 180, L=L, W=W)
SN = [s for s in SN if 'lines' in s]

# ---- the walking network: 4503 to each station, and 5 and 10 minutes round each ----
adj = collections.defaultdict(list); ng = collections.defaultdict(list)
for e in E3:
    if e['type'] != 'way': continue
    P = [en(g['lat'], g['lon']) for g in e.get('geometry', []) if g]
    for a, b in zip(P, P[1:]):
        ka, kb = K(a), K(b); L = math.dist(a, b)
        if L < .01: continue
        adj[ka].append((kb, L)); adj[kb].append((ka, L))
for k in adj: ng[(int(k[0] // 100), int(k[1] // 100))].append(k)
def nearest(p, r, n=6):
    out = []
    for dx in range(-int(r // 100) - 1, int(r // 100) + 2):
        for dy in range(-int(r // 100) - 1, int(r // 100) + 2):
            for k in ng.get((int(p[0] // 100) + dx, int(p[1] // 100) + dy), ()):
                d = math.dist(k, p)
                if d < r: out.append((d, k))
    return sorted(out)[:n]
def dijkstra(src, cut=1e9):
    D = {}; h = []
    for d, k in src:
        if d < D.get(k, 1e18): D[k] = d; heapq.heappush(h, (d, k))
    while h:
        d, k = heapq.heappop(h)
        if d > D.get(k, 1e18) or d > cut: continue
        for kb, L in adj[k]:
            nd = d + L
            if nd < D.get(kb, 1e18) and nd <= cut + 400: D[kb] = nd; heapq.heappush(h, (nd, kb))
    return D
ents = []
for e in E1:
    t = e.get('tags', {})
    if e['type'] == 'node' and t.get('railway') in ('subway_entrance', 'train_station_entrance'):
        ents.append(en(e['lat'], e['lon']))
for s in SN: s['ent'] = []
for p in ents:
    best = min(SN, key=lambda s: math.dist(p, (s['x'], s['y'])))
    if math.dist(p, (best['x'], best['y'])) < 350: best['ent'].append(p); out['en'].append([round(p[0]), round(p[1]), SN.index(best)])
def access(s):
    pts = s['ent'] or [(s['x'], s['y'])]
    src = []
    for p in pts:
        nn = nearest(p, 70 if s['ent'] else 90, 8) or nearest(p, 220, 3)
        src += [(d * 1.2, k) for d, k in nn]
    return src
DH = dijkstra([(d * 1.2, k) for d, k in (nearest(HOME, 160, 8) or nearest(HOME, 400, 3))])
for s in SN:
    src = access(s); s['walk'] = -1
    if src:
        w = min((DH[k] + d for d, k in src if k in DH), default=None)
        if w is not None: s['walk'] = w
    straight = math.dist(HOME, (s['x'], s['y']))
    if s['walk'] > 0 and s['walk'] > straight * 3.2: s['walk'] = -1      # a gap in the mapped paths, not a real detour
    print(f"{s['n']:<28} lines {s['lines']} con {s['con']} lvl {s['lvl']:>2} L {s['L']:.0f} W {s['W']:.0f} straight {straight:6.0f} walk {s['walk']:7.0f} ents {len(s['ent'])}")
for i, s in enumerate(SN):
    if math.dist(HOME, (s['x'], s['y'])) > WALK_R: continue
    src = access(s)
    if not src: continue
    D = dijkstra(src, 800); got = {}
    for mins in (5, 10):
        lim = mins * SPEED; segs = []
        for k, d in D.items():
            if d > lim: continue
            for kb, L in adj[k]:
                db = D.get(kb, 1e18)
                if db <= lim:
                    if k < kb: segs.append([k, kb])
                else:
                    t = (lim - d) / L
                    if t > .02: segs.append([k, (k[0] + (kb[0] - k[0]) * t, k[1] + (kb[1] - k[1]) * t)])
        polys = []
        if segs:
            poly = unary_union(MultiLineString(segs).buffer(28, quad_segs=3)).simplify(7)
            polys = [g for g in (list(poly.geoms) if isinstance(poly, MultiPolygon) else [poly]) if g.area >= 4000]
        got[mins] = polys
    # round a Blue Line station on a building site the streets are not mapped yet: an estimate, a circle of the walk over 1.3
    R10 = 800 / 1.3
    est = s['con'] and sum(g.area for g in got[10]) < .3 * math.pi * R10 * R10
    for mins in (5, 10):
        if est:
            R0 = mins * SPEED / 1.3
            out['wa'].append([i, mins, 1] + enc([(s['x'] + R0 * math.cos(a * math.pi / 18), s['y'] + R0 * math.sin(a * math.pi / 18)) for a in range(36)]))
        else:
            for g in got[mins]: out['wa'].append([i, mins, 0] + enc(list(g.exterior.coords)[:-1]))

for s in SN:
    out['st'].append([round(s['x']), round(s['y']), nm(s['n']), s['lines'], s['con'], s['lvl'], round(s['b'] * 10), round(s['L']), round(s['W']), round(s['walk'])])
em = next((i for i, s in enumerate(SN) if s['n'] == 'Emaar Properties'), None)
if em is not None:
    A = [a for a in areas if math.dist(a[0], (SN[em]['x'], SN[em]['y'])) < 250]
    c = pca(A[0])[0] if A else (SN[em]['x'], SN[em]['y'])
    out['lm'] = [round(c[0]), round(c[1]), 19, 74, em]         # 74 m tall, 38 m wide (RTA, Railway Gazette)
out['nm'] = names
json.dump(out, open('metro.json', 'w'), separators=(',', ':'))
print('tracks', len(out['tr']), 'pillars', len(out['pl']), 'stations', len(out['st']), 'entrances', len(out['en']), 'walk areas', len(out['wa']), 'bytes', os.path.getsize('metro.json'))
