"""The pictures of the guardians' moves, from the player's layers in docs/golem/ataki/.

The player drew them on a transparent ground (1024 x 1024 here): a healing orb in its golden ring
(kula-leczenia), a rune node, a cyan star in a ring (wezel-runy), the green burst of a popped orb
(wybuch-kuli) and an amethyst shard flying with its trail (pocisk). Each is cropped to what it
shows, with a little room for its glow, and made the size the screen needs at most:

* src/assets/golem/fx-orb.webp, fx-rune-node.webp, fx-orb-burst.webp, fx-shot.webp.

For the shard it also prints where its tip and the end of its trail are (as shares of the
picture), so the screen can turn it to fly tip first.

Run from the repository root: python3 art/v37/guardian_moves_assets.py (Pillow, numpy).
"""
import numpy as np
from PIL import Image

SRC = 'docs/golem/ataki/'
OUT = 'src/assets/golem/'
# source, output, the longest side in the game
PICTURES = [
    ('kula-leczenia.webp', 'fx-orb.webp', 256),
    ('wezel-runy.webp', 'fx-rune-node.webp', 192),
    ('wybuch-kuli.webp', 'fx-orb-burst.webp', 384),
    ('pocisk.webp', 'fx-shot.webp', 320),
]
MARGIN = 0.02


def cropped(image):
    alpha = np.asarray(image)[..., 3]
    ys, xs = np.nonzero(alpha > 6)
    pad = int(MARGIN * max(image.size))
    box = (max(0, xs.min() - pad), max(0, ys.min() - pad),
           min(image.width, xs.max() + 1 + pad), min(image.height, ys.max() + 1 + pad))
    return image.crop(box)


def tip_and_tail(image):
    """The crystal's tip (the most bottom-left solid point) and its trail's far end."""
    alpha = np.asarray(image)[..., 3].astype(int)
    w, h = image.size
    ys, xs = np.nonzero(alpha > 200)
    i = np.argmax(ys - xs)
    tip = (xs[i] / w, ys[i] / h)
    ys, xs = np.nonzero(alpha > 24)
    i = np.argmax(xs - ys)
    tail = (xs[i] / w, ys[i] / h)
    return tip, tail


def main():
    for source, out, size in PICTURES:
        image = cropped(Image.open(SRC + source).convert('RGBA'))
        scale = size / max(image.size)
        image = image.resize((round(image.width * scale), round(image.height * scale)), Image.LANCZOS)
        image.save(OUT + out, quality=90, alpha_quality=100, method=6)
        print(f'{out}: {image.width} x {image.height}')
        if out == 'fx-shot.webp':
            (tx, ty), (ex, ey) = tip_and_tail(image)
            print(f'  tip at ({tx:.3f}, {ty:.3f}), trail ends at ({ex:.3f}, {ey:.3f})')


if __name__ == '__main__':
    main()
