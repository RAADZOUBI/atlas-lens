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
js = ''.join(read(n) + '\n' for n in ['intel.js', 'demo.js', 'charts.js', 'app.js'])
html = head + '<script>\n{\n' + data + js + '\n}\n</script>\n</body>\n</html>\n'

with open(os.path.join(ROOT, 'index.html'), 'w', encoding='utf-8') as f:
    f.write(html)
print('index.html', len(html), 'bytes')
