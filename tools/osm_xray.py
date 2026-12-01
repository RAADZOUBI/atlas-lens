#!/usr/bin/env python3
"""Map data for the lens's X-ray (src/xmap.js), from OpenStreetMap.

In:  Overpass JSON files o1..o7 in the current folder (queries: tools/osm_queries.txt), fetched in the Higgsfield
     sandbox (the cloud workspace cannot reach Overpass). Mirror that answers: maps.mail.ru/osm/tools/overpass.
Out: xmap.json — everything in lens world metres (east, north of LAT0/LON0, the lens's own equirectangular
     projection), integers, each line delta-encoded: [x0, y0, dx1, dy1, ...].

  rd  roads        [class, oneway, name, ...pts]   class 0 motorway 1 trunk 2 primary 3 secondary 4 tertiary 5 link 6 street
  mt  metro        [line, status, ...pts]          line 0 Red 1 Green 2 Blue; status 0 open 1 under construction
  st  stations     [x, y, name, line, status]
  po  daily life   [cat, x, y, name]               cat 0 school 1 health 2 park 3 shop 4 mosque 5 sport
  lu  land use     [cat, ...ring]                  cat 0 residential 1 commercial 2 industrial 3 construction 4 recreation 5 education
  cm  communities  [name, ...ring]                 Dubai's communities (admin level 10, Business Bay and DIFC at 8)
  nm  names        strings, indexed by the name fields (-1 = none)
"""
import json, math, os

LAT0, LON0 = 25.20985, 55.34825
MLON, MLAT = 111320 * math.cos(math.radians(LAT0)), 110540
BOX = (-10000, -5000, 6000, 9000)          # world metres: what the X-ray can see from the Creek Harbour stops
HOME = (-54.8, -17.8)                       # home 4503
STREET_R = 4500                             # residential streets only this close to 4503 (the file stays small)

def en(lat, lon): return ((lon - LON0) * MLON, (lat - LAT0) * MLAT)
def inbox(p, m=0): return BOX[0] - m <= p[0] <= BOX[2] + m and BOX[1] - m <= p[1] <= BOX[3] + m

def rdp(pts, eps):
    if len(pts) < 3: return pts
    keep = [False] * len(pts); keep[0] = keep[-1] = True; st = [(0, len(pts) - 1)]
    while st:
        a, b = st.pop(); ax, ay = pts[a]; bx, by = pts[b]; dx, dy = bx - ax, by - ay; L = math.hypot(dx, dy) or 1e-9
        i_max, d_max = -1, eps
        for i in range(a + 1, b):
            px, py = pts[i]; d = abs(dy * (px - ax) - dx * (py - ay)) / L
            if d > d_max: i_max, d_max = i, d
        if i_max >= 0: keep[i_max] = True; st += [(a, i_max), (i_max, b)]
    return [p for p, k in zip(pts, keep) if k]

def rdp_ring(r, eps):          # a closed ring: split at the point farthest from the first, simplify both halves
    if r[0] == r[-1]: r = r[:-1]
    if len(r) < 4: return r
    k = max(range(len(r)), key=lambda i: (r[i][0] - r[0][0]) ** 2 + (r[i][1] - r[0][1]) ** 2)
    return rdp(r[:k + 1], eps) + rdp(r[k:] + [r[0]], eps)[1:-1]

names, NI = [], {}
def nm(s):
    if not s: return -1
    if s not in NI: NI[s] = len(names); names.append(s)
    return NI[s]
def enc(pts):
    out, px, py = [], 0, 0
    for i, (x, y) in enumerate(pts):
        xi, yi = round(x), round(y)
        out += [xi, yi] if i == 0 else [xi - px, yi - py]
        px, py = xi, yi
    return out
def name_of(t): return t.get('name:en') or t.get('name') or ''
def geom(e): return [en(g['lat'], g['lon']) for g in e.get('geometry', []) if g]
def load(f): return json.load(open(f))['elements'] if os.path.exists(f) else []
def area(r): return abs(sum(r[i][0] * r[i - 1][1] - r[i - 1][0] * r[i][1] for i in range(len(r)))) / 2

out = {'v': 1, 'src': 'OpenStreetMap contributors (ODbL), Overpass, Dec 2026', 'rd': [], 'mt': [], 'st': [], 'po': [], 'lu': [], 'cm': []}

# roads
RC = {'motorway': 0, 'trunk': 1, 'primary': 2, 'secondary': 3, 'tertiary': 4, 'residential': 6, 'unclassified': 6, 'living_street': 6}
for f in ('o1.json', 'o2.json'):
    for e in load(f):
        t = e.get('tags', {}); h = t.get('highway', '')
        c = 5 if h.endswith('_link') else RC.get(h)
        if c is None: continue
        p = geom(e)
        if len(p) < 2 or not any(inbox(q, 300) for q in p): continue
        if c == 6 and min(math.hypot(q[0] - HOME[0], q[1] - HOME[1]) for q in p) > STREET_R: continue
        ow = t.get('oneway', '')
        one = 1 if ow in ('yes', '1', 'true') or h == 'motorway' or t.get('junction') == 'roundabout' else 0
        if ow == '-1': p, one = p[::-1], 1
        p = rdp(p, 3.0 if c == 6 else 2.0)
        out['rd'].append([c, one, nm(name_of(t) or t.get('ref', ''))] + enc(p))

# metro: the route relations give the line of each track; the Blue Line is still a construction site in OSM
# o7 holds the route relations' members (ids only: with geometry the query times out); the tracks come from o3
seen, line_of = set(), {}
for e in load('o7.json'):
    t = e.get('tags', {}); ref = (t.get('ref', '') + ' ' + t.get('name', '')).lower()
    ln = 0 if 'red' in ref else 1 if 'green' in ref else None
    if ln is None: continue
    for m in e.get('members', []):
        if m.get('type') == 'way': line_of.setdefault(m['ref'], ln)
for e in load('o3.json'):
    t = e.get('tags', {})
    if e['type'] == 'way' and t.get('railway') == 'subway' and e['id'] in line_of:
        p = geom(e)
        if len(p) > 1 and any(inbox(q, 500) for q in p): out['mt'].append([line_of[e['id']], 0] + enc(rdp(p, 2.0))); seen.add(e['id'])
for e in load('o3.json'):
    t = e.get('tags', {})
    if e['type'] == 'way' and t.get('railway') == 'construction' and t.get('construction') in ('subway', 'light_rail'):
        p = geom(e)
        if len(p) > 1: out['mt'].append([2, 1] + enc(rdp(p, 2.0)))
    if e['type'] == 'way' and t.get('railway') == 'subway' and e['id'] not in seen:   # track not in a route relation (depots, tails)
        p = geom(e); nmn = name_of(t).lower()
        ln = 0 if 'red' in nmn else 1 if 'green' in nmn else None
        if ln is not None and len(p) > 1: out['mt'].append([ln, 0] + enc(rdp(p, 2.0)))
# stations: metro only (OSM also has abra, water bus and bus stations here)
AR = {'إعمار العقارية': 'Emaar Properties', 'دبي فيستيفال سيتي': 'Dubai Festival City', 'سوق السيارات': 'Souq Al Sayarat'}
RED = {'Burj Khalifa / Dubai Mall', 'Business Bay', 'Emirates Towers', 'Financial Centre', 'World Trade Centre', 'max', 'ADCB', 'BurJuman',
       'Union', 'Al Rigga', 'Deira City Centre', 'Al Garhoud', 'GGICO', 'Airport Terminal 1', 'Airport Terminal 3', 'Emirates', 'Centrepoint'}
for e in load('o3.json'):
    t = e.get('tags', {})
    if e['type'] != 'node': continue
    is_metro = t.get('station') in ('subway', 'light_rail') or t.get('subway') == 'yes' or 'metro' in (t.get('network', '') + t.get('operator', '')).lower()
    if not is_metro or t.get('railway') not in ('station', 'halt', 'construction') and t.get('public_transport') != 'station': continue
    x, y = en(e['lat'], e['lon'])
    if not inbox((x, y), 300): continue
    # the line: the nearest open track within 200 m, else the nearest track
    best = {0: (1e18, 0), 1: (1e18, 0)}
    for m in out['mt']:
        px, py = m[2], m[3]
        for i in range(2, len(m), 2):
            if i > 2: px += m[i]; py += m[i + 1]
            d = (px - x) ** 2 + (py - y) ** 2
            if d < best[m[1]][0]: best[m[1]] = (d, m[0])
    # OSM lacks some tunnel track here, so the nearest open track can be far: Red Line names decide, the three
    # stations with only Arabic names are the Blue Line's (under construction, opens 2029)
    n = AR.get(t.get('name', ''), name_of(t))
    if t.get('name', '') in AR: bl, con = 2, 1
    elif n in RED: bl, con = 0, 0
    else: bl, con = best[0][1], 0
    if any(abs(s[0] - x) < 150 and abs(s[1] - y) < 150 for s in out['st']): continue     # the same station mapped twice
    out['st'].append([round(x), round(y), nm(n), bl, con])

# daily life
def pcat(t):
    a, l, s = t.get('amenity'), t.get('leisure'), t.get('shop')
    if a in ('school', 'kindergarten', 'college', 'university'): return 0
    if a in ('hospital', 'clinic', 'doctors'): return 1
    if l in ('park', 'nature_reserve', 'playground') or (l == 'garden' and name_of(t)): return 2
    if s in ('supermarket', 'mall'): return 3
    if a == 'place_of_worship' and t.get('religion', 'muslim') == 'muslim': return 4
    if l in ('sports_centre', 'fitness_centre'): return 5
    return None
for e in load('o4.json'):
    t = e.get('tags', {}); c = pcat(t)
    if c is None: continue
    ll = (e['lat'], e['lon']) if e['type'] == 'node' else (e['center']['lat'], e['center']['lon']) if 'center' in e else None
    if not ll: continue
    x, y = en(*ll)
    if inbox((x, y)): out['po'].append([c, round(x), round(y), nm(name_of(t))])

# land use
LC = {'residential': 0, 'commercial': 1, 'retail': 1, 'industrial': 2, 'construction': 3, 'recreation_ground': 4, 'education': 5, 'religious': 5}
for e in load('o5.json'):
    t = e.get('tags', {})
    if e['type'] != 'way' or t.get('landuse') not in LC: continue
    p = geom(e)
    if len(p) < 4 or area(p) < 3000 or not any(inbox(q) for q in p): continue
    p = rdp_ring(p, 4.0)
    if len(p) >= 3: out['lu'].append([LC[t['landuse']]] + enc(p))

# communities: join each relation's outer ways into rings
def rings(e):
    segs = [[en(g['lat'], g['lon']) for g in m.get('geometry', []) if g] for m in e.get('members', []) if m.get('type') == 'way' and m.get('role') in ('outer', '')]
    segs = [s for s in segs if len(s) > 1]; R = []
    close = lambda a, b: abs(a[0] - b[0]) < .5 and abs(a[1] - b[1]) < .5
    while segs:
        r = segs.pop(0); grew = True
        while grew and not close(r[0], r[-1]):
            grew = False
            for i, s in enumerate(segs):
                if close(r[-1], s[0]): r += s[1:]
                elif close(r[-1], s[-1]): r += s[::-1][1:]
                elif close(r[0], s[-1]): r = s[:-1] + r
                elif close(r[0], s[0]): r = s[::-1][:-1] + r
                else: continue
                segs.pop(i); grew = True; break
        if close(r[0], r[-1]) and len(r) > 3: R.append(r[:-1])
    return R
done = set()
for e in load('o6.json'):
    t = e.get('tags', {}); n = name_of(t)
    if e['type'] != 'relation' or not n or n in done: continue
    for r in rings(e):
        if area(r) > 2e5 and any(inbox(q) for q in r):
            out['cm'].append([nm(n)] + enc(rdp_ring(r + [r[0]], 8.0))); done.add(n)

out['nm'] = names
json.dump(out, open('xmap.json', 'w'), separators=(',', ':'))
print({k: len(v) for k, v in out.items() if isinstance(v, list)}, 'bytes', os.path.getsize('xmap.json'))
