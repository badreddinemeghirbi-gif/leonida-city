"""
Builds the neon basemap tiles in public/tiles from the GTA VI community map.

Source: "GTA VI Map Tiles (CC BY 4.0) — https://map.gtadb.org", tile set
yanis,18 (Yanis & the GTA Mapping Community). Changes made here: recoloured
to a dark neon style, the legend/credits panel east of the map masked out,
re-encoded as WebP. Keep the credit on /credits and on the map.

Usage:
  GIT_LFS_SKIP_SMUDGE=1 git clone --depth 1 --filter=blob:none --no-checkout \
      https://github.com/rolux/gtadb.org /tmp/gtadb
  cd /tmp/gtadb && git checkout HEAD -- "maps/tiles/6/yanis,18/0" ... "maps/tiles/6/yanis,18/4"
  python3 scripts/build-map-tiles.py /tmp/gtadb/maps/tiles/6/yanis,18 public/tiles

Tile scheme (gtadb): level bounds -16384..16384 m on both axes, origin top-left
(north-west), 256 px tiles, 2^(z+2) tiles per side, 32/2^z metres per pixel.
Files are written as <z>/<y>_<x>.webp plus index.json listing what exists.
"""
import json
import os
import sys

import numpy as np
from PIL import Image

SRC, OUT = sys.argv[1], sys.argv[2]
MAX_Z = 4
MASK_EAST_OF = 3900  # world metres; the legend panel sits east of the map
OCEAN = np.array([6, 6, 18], np.float32) / 255


def neon(a):
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    mx, mn = a.max(-1), a.min(-1)
    sat = (mx - mn) / (mx + 1e-6)
    lum = 0.299 * r + 0.587 * g + 0.114 * b
    water = (b > r + 0.12) & (b > g - 0.02)
    land = np.stack([0.10 + lum * 0.22, 0.06 + lum * 0.16, 0.16 + lum * 0.30], -1)
    bright = np.clip((lum - 0.72) / 0.25, 0, 1) * np.clip(1 - sat * 1.6, 0, 1)
    out = land + np.array([0.0, 0.95, 1.0]) * bright[..., None] * 0.75
    pinkish = (r > 0.7) & (g < 0.55) & (b > 0.45)
    out[pinkish] = np.array([1.0, 0.1, 0.6]) * 0.85
    wat = np.stack([OCEAN[0] + 0.02 * lum, OCEAN[1] + 0.10 * lum, OCEAN[2] + 0.22 * lum], -1)
    return np.where(water[..., None], wat, out)


DEEP = neon(np.array([[[44, 103, 164]]], np.float32) / 255)[0, 0]  # open-sea colour after restyle
index = {}
for z in range(MAX_Z + 1):
    mppx = 32 / 2 ** z
    src_dir = os.path.join(SRC, str(z))
    out_dir = os.path.join(OUT, str(z))
    os.makedirs(out_dir, exist_ok=True)
    names = []
    for f in sorted(os.listdir(src_dir)):
        stem = f.rsplit('.', 1)[0]
        _, y, x = map(int, stem.split(','))
        x0 = x * 256 * mppx - 16384
        if x0 >= MASK_EAST_OF:
            continue  # pure legend / open sea — the page background shows the same colour
        try:
            a = np.asarray(Image.open(os.path.join(src_dir, f)).convert('RGB')).astype(np.float32) / 255
        except OSError:
            print('skipped unreadable', f)
            continue
        out = neon(a)
        cols = x0 + (np.arange(256) + 0.5) * mppx
        out[:, cols >= MASK_EAST_OF] = DEEP
        Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8)).save(
            os.path.join(out_dir, f'{y}_{x}.webp'), quality=72, method=4)
        names.append(f'{y}_{x}')
    index[z] = names
    print(z, len(names))

with open(os.path.join(OUT, 'index.json'), 'w') as fh:
    json.dump({'maxZoom': MAX_Z, 'tiles': index}, fh, separators=(',', ':'))
