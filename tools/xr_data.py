#!/usr/bin/env python3
"""X-ray step 4 data, on the lens's own metric grid round home 4503 (world metres east and north of LAT0/LON0).

Run in the sandbox (internet, rasterio): python3 tools/xr_data.py
  pip install --target /home/user/pylib rasterio; PYTHONPATH=/home/user/pylib python3 tools/xr_data.py

Inputs (downloaded next to this script's working directory):
  evo.tif   DLR World Settlement Footprint evolution, tile 54_24 (1985-2015, 30 m, value = year first seen as settlement)
            https://download.geoservice.dlr.de/WSF_EVO/files/WSFevolution_v1_54_24.tif
  w19.tif   DLR WSF 2019, tile 54_24 (10 m, 255 = settlement)
            https://download.geoservice.dlr.de/WSF2019/files/WSF2019_v1_54_24.tif
  pop26.tif WorldPop Global2 R2025A v1, 2026, UAE, constrained, 100 m (people per cell, modelled)
            https://data.worldpop.org/GIS/Population/Global_2015_2030/R2025A/2026/ARE/v1/100m/constrained/are_pop_2026_CN_100m_R2025A_v1.tif

Outputs:
  xpop.json  people per 100 m cell, 180 x 180 round the home (18 km square), Uint16 little endian, base64; row 0 = south.
             On the CDN: media 660bee5e-820e-4492-8f20-81988d6cc80d (XPOP_URL in src/xmap.js).
  xage.json  first year built per 30 m cell (codes: 0 not built by 2019, 1-31 = 1985-2015 with 1 = 1985 or before,
             35 = 2016-2019), run-length encoded. Not used yet: the satellite record dates the first building on the ground,
             so rebuilt districts read old (Downtown about 1990, Business Bay about 1994).

Checks (2 Dec 2026): WorldPop 2026 gives 11.48 M for the UAE, 4.41 M in a Dubai box, 457,649 within 6.5 km of 4503 and
3,581 within 1 km. Its people per 100 m peak near 200 here: it spreads people over built ground, not by height, so tower
districts are undercounted. GHSL GHS-POP 2025 (volume-based) was checked too: 512 within 1 km, Creek Harbour almost empty.
"""
import base64, json, math
import numpy as np
import rasterio

LAT0, LON0 = 25.20985, 55.34825
MLON, MLAT = 111320 * math.cos(LAT0 * math.pi / 180), 110540
H = 9000


def grid(dx):
    nx = int(2 * H / dx)
    c = -H + (np.arange(nx) + .5) * dx
    E, N = np.meshgrid(c, c)          # row 0 = south
    return nx, E, N


def sample(f, E, N, k=0):
    """Nearest pixel of raster f under each (E, N); with k > 0 the max over a (2k+1)^2 neighbourhood."""
    with rasterio.open(f) as d:
        T = d.transform
        lon, lat = LON0 + E / MLON, LAT0 + N / MLAT
        col = np.floor((lon - T.c) / T.a).astype(int)
        row = np.floor((lat - T.f) / T.e).astype(int)
        r0, r1, c0, c1 = row.min() - k, row.max() + k + 1, col.min() - k, col.max() + k + 1
        a = d.read(1, window=rasterio.windows.Window(c0, r0, c1 - c0, r1 - r0))
        out = np.zeros(E.shape, a.dtype)
        for dr in range(-k, k + 1):
            for dc in range(-k, k + 1):
                out = np.maximum(out, a[row - r0 + dr, col - c0 + dc])
        return out


def age():
    nx, E, N = grid(30)
    evo = sample('evo.tif', E, N).astype(np.int32)
    w19 = sample('w19.tif', E, N, 1)
    code = np.where(evo > 0, evo - 1984, np.where(w19 > 0, 35, 0)).astype(np.uint8)
    flat, rle, i = code.ravel(), [], 0
    while i < flat.size:
        j = i
        while j < flat.size and flat[j] == flat[i]:
            j += 1
        rle += [int(flat[i]), j - i]
        i = j
    return {'dx': 30, 'nx': nx, 'rle': rle}


def people():
    P = 100
    n = int(2 * H / P)
    pop = np.zeros((n, n))
    with rasterio.open('pop26.tif') as d:
        T = d.transform
        r0, c0 = d.index(LON0 - H / MLON * 1.2, LAT0 + H / MLAT * 1.2)
        r1, c1 = d.index(LON0 + H / MLON * 1.2, LAT0 - H / MLAT * 1.2)
        a = d.read(1, window=rasterio.windows.Window(c0, r0, c1 - c0, r1 - r0)).astype('float64')
        a[a < 0] = 0
        rr, cc = np.nonzero(a)
        lon, lat = T.c + (c0 + cc + .5) * T.a, T.f + (r0 + rr + .5) * T.e
        e, nn = (lon - LON0) * MLON, (lat - LAT0) * MLAT
        ii, jj = np.floor((e + H) / P).astype(int), np.floor((nn + H) / P).astype(int)
        ok = (ii >= 0) & (ii < n) & (jj >= 0) & (jj < n)
        np.add.at(pop, (jj[ok], ii[ok]), a[rr[ok], cc[ok]])   # each pixel whole into the cell under its centre
    u = np.round(pop).astype('<u2')
    return {'v': 1, 'H': H, 'dx': P, 'nx': n, 'b64': base64.b64encode(u.tobytes()).decode(), 'unit': 'people per 100 m cell, modelled',
            'src': 'WorldPop Global2 R2025A v1, 2026, constrained, 100 m (people per cell, modelled), CC BY 4.0'}


if __name__ == '__main__':
    open('xpop.json', 'w').write(json.dumps(people(), separators=(',', ':')))
    a = age()
    open('xage.json', 'w').write(json.dumps({'v': 1, 'H': H, 'age': a,
        'src': 'DLR World Settlement Footprint: WSF evolution (1985-2015, 30 m) and WSF 2019 (10 m), CC BY 4.0'}, separators=(',', ':')))
    print('xpop.json and xage.json written')
