#!/usr/bin/env python3
"""Build index.html from the files in src/.

Run:  python3 build.py
"""
import os

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, 'src')


def read(name):
    with open(os.path.join(SRC, name), encoding='utf-8') as f:
        return f.read()


head = read('head.html')
data = read('data.js')
js = ''.join(read(n) + '\n' for n in ['intel.js', 'demo.js', 'charts.js', 'live.js', 'twin.js', 'app.js', 'xray.js', 'xmap.js', 'xsun.js', 'xair.js', 'xtraf.js', 'bones.js', 'xmetro.js', 'home.js', 'island.js', 'dxb.js', 'engine.js', 'eng2.js', 'lens3d.js', 'shell.js', 'filters.js', 'gdx.js', 'livemood.js', 'desk-cases.js', 'desk-today.js', 'desk-engine.js', 'desk-v4.js', 'desk-kit.js', 'desk-media.js', 'desk-v2.js', 'desk.js', 'v3.js'])

# Mapbox public token for Live 3D: from the MAPBOX_TOKEN environment variable or a local .mapbox_token file
token = os.environ.get('MAPBOX_TOKEN', '').strip()
token_file = os.path.join(ROOT, '.mapbox_token')
if not token and os.path.exists(token_file):
    with open(token_file, encoding='utf-8') as f:
        token = f.read().strip()
if token:
    js = js.replace('%%MAPBOX_TOKEN%%', token)
html = head + '<script>\n{\n' + data + js + '\n}\n</script>\n</body>\n</html>\n'

with open(os.path.join(ROOT, 'index.html'), 'w', encoding='utf-8') as f:
    f.write(html)
print('index.html', len(html), 'bytes')
