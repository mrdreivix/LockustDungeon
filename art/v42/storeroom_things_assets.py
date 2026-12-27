"""Two more things to dig through in Zapomniany skład, from the player's pictures in docs/komnaty/sklad/.

The player drew an old crate in four stages, from whole to smashed open (skrzynia-0 … skrzynia-3),
and a pile of junk in four stages, from a heap of planks, sacks, rope, stones and broken pots to
dug-up earth (rupiecie-0 … rupiecie-3), all 2048 px squares on a transparent ground. Out of them:

* src/assets/storeroom/crate-0.webp … crate-3.webp and junk-0.webp … junk-3.webp: each thing's
  stages cut by one box (the box around all four), so that they stand on the same spot when they
  swap; the faint specks of the transparent ground are cleared;
* src/assets/storeroom/splinter-0.webp … splinter-4.webp: splinters of wood lying around the
  smashed crate, to fly off the crate (and the junk);
* src/assets/storeroom/shard-0.webp … shard-4.webp: a shard of a pot, bits of pots and stones lying
  around the dug-up junk (only their solid part: the dirt under them stays), to fly off the junk.

It prints the sizes (for sceneArt.ts). Run from the repository root:
python3 art/v42/storeroom_things_assets.py (OpenCV, Pillow, numpy).
"""
import cv2
import numpy as np
from PIL import Image

SRC = 'docs/komnaty/sklad/'
OUT = 'src/assets/storeroom/'
THINGS = [('crate', 'skrzynia', 420), ('junk', 'rupiecie', 560)]
# a point on each piece (in the source's pixels): splinters on the smashed crate's floor, shards
# and stones on the dug-up earth
SPLINTERS = ('skrzynia-3', [(275, 1451), (1198, 1672), (1724, 1469), (664, 1658), (707, 1738)])
SHARDS = ('rupiecie-3', [(1525, 1667), (568, 1626), (692, 1628), (1796, 1557), (726, 1663)])
PIECE_SCALE = 0.5


def load(name):
    image = np.array(Image.open(SRC + name + '.webp').convert('RGBA'))
    image[image[..., 3] <= 8] = 0  # the specks of the ground
    return image


def things():
    for thing, source, width in THINGS:
        stages = [load(f'{source}-{i}') for i in range(4)]
        boxes = []
        for stage in stages:
            ys, xs = np.nonzero(stage[..., 3] > 8)
            boxes.append((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
        pad = 6
        x0 = max(0, min(b[0] for b in boxes) - pad)
        y0 = max(0, min(b[1] for b in boxes) - pad)
        x1 = min(stages[0].shape[1], max(b[2] for b in boxes) + pad)
        y1 = min(stages[0].shape[0], max(b[3] for b in boxes) + pad)
        size = (width, round((y1 - y0) * width / (x1 - x0)))
        for i, stage in enumerate(stages):
            Image.fromarray(stage[y0:y1, x0:x1]).resize(size, Image.LANCZOS).save(
                OUT + f'{thing}-{i}.webp', quality=86, alpha_quality=100, method=6)
        print(f'{thing}-*.webp: {size[0]} x {size[1]}')


def pieces(name, points, out, solid):
    """The pieces of a picture lying where `points` are, each cut on its own."""
    image = load(name)
    mask = (image[..., 3] > 40).astype(np.uint8)
    _, labels = cv2.connectedComponents(mask, connectivity=8)
    for i, (px, py) in enumerate(points):
        label = labels[py, px]
        assert label > 0, (name, px, py)
        piece = image.copy()
        piece[labels != label] = 0
        if solid:
            # only what is solid: the soft dirt under a shard stays on the ground
            piece[piece[..., 3] < 250] = 0
        ys, xs = np.nonzero(piece[..., 3])
        crop = piece[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
        w = max(1, round(crop.shape[1] * PIECE_SCALE))
        h = max(1, round(crop.shape[0] * PIECE_SCALE))
        Image.fromarray(crop).resize((w, h), Image.LANCZOS).save(
            OUT + f'{out}-{i}.webp', quality=88, alpha_quality=100, method=6)
        print(f'{out}-{i}.webp: {w} x {h}')


if __name__ == '__main__':
    things()
    pieces(*SPLINTERS, 'splinter', solid=False)
    pieces(*SHARDS, 'shard', solid=True)
