"""Cuts the key pictures out of the player's two pictures, both already on a transparent
background with the glow kept as soft light (docs/pek-kluczy.png, 2048 × 2048: the key ring;
docs/klucze.png, 2720 × 1530: the four keys side by side):

    python3 art/v28/keys.py docs/pek-kluczy.png docs/klucze.png src/assets

Needs Python 3 with numpy, opencv-python and Pillow. Writes (WebP):

    rooms/cellar-keyring.webp  the key ring for the cellar wall, 300 px wide (2.5 px to a scene
                               unit, drawn 120 units wide), with its soft shadow on the wall
    keys/keyring.webp          the same key ring without the shadow, 240 px wide: the picture
                               in the key window's header
    keys/key-common.webp, key-rare.webp, key-epic.webp, key-legendary.webp
                               the four keys standing up, each with its glow and sparkles, all
                               to one scale (320 px tall), for the tiles of the key window

The pictures are only cropped and scaled (with the colour weighted by the transparency, so no
dark fringe creeps into the glow). The shadow on the wall is the opaque part of the ring,
blurred and moved down and to the right, under the ring and its light.
"""
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

RING_CROP = (130, 115, 1950, 1955)  # x0, y0, x1, y1: the key ring with its glow, room for shadow
# where the ring's strap is riveted (to hang it on the wall), in the source picture
RING_RIVET = (1024, 222)
KEYS_CROP_Y = (120, 1460)
KEYS_CROP_X = {  # each key with its glow; the purple and golden glows meet at 1898
    'common': (140, 590),
    'rare': (690, 1270),
    'epic': (1300, 1898),
    'legendary': (1898, 2690),
}
SHADOW = {'blur': 3.0, 'dx': 3, 'dy': 5, 'opacity': 0.42, 'rgb': (30, 16, 44)}


def load(path):
    rgba = np.asarray(Image.open(path).convert('RGBA')).astype(np.float32) / 255
    rgba[..., 3] = np.where(rgba[..., 3] < 6 / 255, 0, rgba[..., 3])  # specks in the margins
    return rgba


def resize(rgba, width, height):
    """Scales a picture down with its colour weighted by its transparency."""
    alpha = rgba[..., 3:]
    small_alpha = cv2.resize(alpha, (width, height), interpolation=cv2.INTER_AREA)
    small = cv2.resize(rgba[..., :3] * alpha, (width, height), interpolation=cv2.INTER_AREA)
    small_alpha = small_alpha.reshape(height, width, 1)
    return np.concatenate([small / np.maximum(small_alpha, 1e-4), small_alpha], axis=2)


def scaled(rgba, box, width=None, height=None):
    x0, y0, x1, y1 = box
    crop = rgba[y0:y1, x0:x1]
    h, w = crop.shape[:2]
    if width is None:
        width = round(w * height / h)
    else:
        height = round(h * width / w)
    return resize(crop, width, height)


def with_shadow(rgba):
    """The picture over its own soft shadow (the opaque parts, blurred and moved)."""
    solid = (rgba[..., 3] > 0.85).astype(np.float32)
    shadow = cv2.GaussianBlur(solid, (0, 0), SHADOW['blur'])
    shadow = np.roll(np.roll(shadow, SHADOW['dy'], axis=0), SHADOW['dx'], axis=1)
    shadow_alpha = shadow * SHADOW['opacity']
    over = rgba[..., 3:]
    alpha = over + shadow_alpha[..., None] * (1 - over)
    colour = rgba[..., :3] * over + np.array(SHADOW['rgb'], np.float32) / 255 * (
        shadow_alpha[..., None] * (1 - over)
    )
    return np.concatenate([colour / np.maximum(alpha, 1e-4), alpha], axis=2)


def save(rgba, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    pixels = (rgba.clip(0, 1) * 255).round().astype(np.uint8)
    Image.fromarray(pixels, 'RGBA').save(path, 'WEBP', quality=88, method=6, alpha_quality=95)
    print(path, pixels.shape[1], '×', pixels.shape[0], path.stat().st_size, 'bytes')


def main():
    ring_path, keys_path, out = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3])
    ring = load(ring_path)
    save(with_shadow(scaled(ring, RING_CROP, width=300)), out / 'rooms' / 'cellar-keyring.webp')
    save(scaled(ring, RING_CROP, width=240), out / 'keys' / 'keyring.webp')
    x0, y0 = RING_CROP[:2]
    w = RING_CROP[2] - x0
    print('rivet at', (RING_RIVET[0] - x0) / w, (RING_RIVET[1] - y0) / w, '(of the width)')

    keys = load(keys_path)
    top, bottom = KEYS_CROP_Y
    for kind, (left, right) in KEYS_CROP_X.items():
        save(scaled(keys, (left, top, right, bottom), height=320), out / 'keys' / f'key-{kind}.webp')


if __name__ == '__main__':
    main()
