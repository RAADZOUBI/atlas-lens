# tools/metro — the metro for the lens (src/xmetro.js)

1. In the Higgsfield sandbox, run the three Overpass queries in `queries.txt` (mirror: maps.mail.ru) and save m1.json, m2.json, m3.json.
2. `pip install --target /home/user/pylib shapely`, then `PYTHONPATH=/home/user/pylib python3 metro_data.py` -> `metro.json` (about 52 KB).
3. Upload metro.json to the Higgsfield CDN (media_upload, curl PUT, media_confirm) and put its id in `XMT_URL` (src/xmetro.js).

What it makes and from what: see the docstring at the top of `metro_data.py`. Names: OSM `name:en`; the Blue Line's stations
have Arabic names only, so `AR2EN` gives Dubai Festival City, Emaar Properties and Auto Market. Creek is the Blue Line's
interchange (RTA): `EXTRA` adds the line by hand, because OSM's Blue track stops short of the station.
