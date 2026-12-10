# Phone screenshots of the live map: lay the map's own frame (saved by tmap.js) under the shot's dark map area.
# python3 tmapcomp.py <shots dir> <tag> ; writes <name>_c.jpg next to each phone shot that has a frame
import glob, json, os, sys
import numpy as np
from PIL import Image
d, tag = sys.argv[1], sys.argv[2]
for f in sorted(glob.glob(os.path.join(d, f'{tag}_phone_*_map.jpg'))):
    base = f[:-8]; shot = base + '.jpg'
    if not os.path.exists(shot): continue
    S = Image.open(shot).convert('RGB'); x, y, w, h = json.load(open(base + '_map.json'))
    k = S.width / 390.0   # device pixels per CSS pixel (the phone viewport is 390 wide)
    box = tuple(int(round(v * k)) for v in (x, y, x + w, y + h))
    M = Image.open(f).convert('RGB').resize((box[2] - box[0], box[3] - box[1]))
    a = np.asarray(S.crop(box)).astype(np.int16); m = np.asarray(M).astype(np.int16)
    dark = (a.max(axis=2) < 26)[..., None]          # the empty map area (its container is near black)
    out = np.where(dark, m, a).astype(np.uint8)
    S.paste(Image.fromarray(out), box[:2]); S.save(base + '_c.jpg', quality=86)
    print(os.path.basename(base) + '_c.jpg')
