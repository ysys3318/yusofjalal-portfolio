"""Flatten a scene for a quick look: python3 tools/worlds/preview.py jeddah out.png"""
import importlib
import sys

from PIL import Image
from px import H, W


def flat(layers):
    im = Image.new("RGB", (W, H))
    p = im.load()
    for L in layers:
        for y in range(H):
            for x in range(W):
                if L.c[y][x]:
                    p[x, y] = L.c[y][x]
    return im


if __name__ == "__main__":
    im = flat(importlib.import_module(sys.argv[1]).paint())
    im.resize((W * 3, H * 3), 0).save(sys.argv[2])
