"""A barrel and a pile of planks to dig through in Zapomniany skład, from the player's pictures.

Sources in docs/komnaty/sklad/ (1024 px squares on a transparent ground): a barrel from whole
through cracked and holed to its smashed bottom with the hoops around it (beczka-0 … beczka-3),
and a pile of planks from a tall heap with rope and cobwebs through a flatter one and a ring of
planks round a pit to bare earth with a few planks left (deski-0 … deski-3).

The stages were not drawn to one scale (the whole barrel is smaller than the cracked one, the
flatter pile and the bare earth sit higher and are smaller), so each is first scaled about a point
of its own — the middle of what it stands on — and that point put at one spot of a common canvas
(FIT, measured by eye on the pictures). Then, as for the other things (art/v40, art/v42):

* src/assets/storeroom/barrel-0.webp … barrel-3.webp and planks-0.webp … planks-3.webp: each
  thing's stages cut by the box around all four, so they stand on the same spot when they swap;
* src/assets/storeroom/stave-0.webp … stave-4.webp: broken staves lying around the barrel, to
  fly off it.

It prints the sizes (for sceneArt.ts). Run from the repository root:
python3 art/v43/storeroom_wood_assets.py (OpenCV, Pillow, numpy).
"""
import cv2
import numpy as np
from PIL import Image

SRC = 'docs/komnaty/sklad/'
OUT = 'src/assets/storeroom/'
CANVAS = 1024
TARGET = (512, 880)
# per stage: how much to scale it, and the point (source px) that goes to TARGET
THINGS = {
    'barrel': ('beczka', 360, [
        (1.168, (511, 857)),  # whole: drawn smaller than the rest
        (1.0, (511, 880)),
        (0.89, (512, 905)),  # holed: drawn bigger
        (0.86, (512, 712)),  # its bottom: the tub's front edge stands where the barrel stood
    ]),
    'planks': ('deski', 520, [
        (1.0, (514, 863)),
        (1.063, (505, 811)),  # the flatter pile: smaller and higher up
        (1.0, (514, 864)),
        (1.11, (512, 759)),  # the bare earth: smaller and higher up
    ]),
}
# a point on each broken stave lying around the barrel (source px)
STAVES = [('beczka-2', (169, 903)), ('beczka-2', (602, 946)), ('beczka-2', (657, 919)),
          ('beczka-3', (113, 740)), ('beczka-3', (534, 784))]
PIECE_SCALE = 0.5


def load(name):
    image = Image.open(SRC + name + '.webp').convert('RGBA')
    pixels = np.array(image)
    pixels[pixels[..., 3] <= 8] = 0  # the specks of the ground
    return Image.fromarray(pixels)


def fitted(name, scale, anchor):
    image = load(name)
    image = image.resize((round(image.width * scale), round(image.height * scale)), Image.LANCZOS)
    canvas = Image.new('RGBA', (CANVAS, CANVAS), (0, 0, 0, 0))
    canvas.paste(image, (round(TARGET[0] - anchor[0] * scale), round(TARGET[1] - anchor[1] * scale)), image)
    return np.array(canvas)


def things():
    for thing, (source, width, fits) in THINGS.items():
        stages = [fitted(f'{source}-{i}', *fit) for i, fit in enumerate(fits)]
        boxes = []
        for stage in stages:
            ys, xs = np.nonzero(stage[..., 3] > 8)
            boxes.append((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
        pad = 6
        x0 = max(0, min(b[0] for b in boxes) - pad)
        y0 = max(0, min(b[1] for b in boxes) - pad)
        x1 = min(CANVAS, max(b[2] for b in boxes) + pad)
        y1 = min(CANVAS, max(b[3] for b in boxes) + pad)
        size = (width, round((y1 - y0) * width / (x1 - x0)))
        for i, stage in enumerate(stages):
            Image.fromarray(stage[y0:y1, x0:x1]).resize(size, Image.LANCZOS).save(
                OUT + f'{thing}-{i}.webp', quality=86, alpha_quality=100, method=6)
        print(f'{thing}-*.webp: {size[0]} x {size[1]}')


def staves():
    for i, (name, (px, py)) in enumerate(STAVES):
        image = np.array(load(name))
        _, labels = cv2.connectedComponents((image[..., 3] > 40).astype(np.uint8), connectivity=8)
        label = labels[py, px]
        assert label > 0, (name, px, py)
        piece = image.copy()
        piece[labels != label] = 0
        ys, xs = np.nonzero(piece[..., 3])
        crop = piece[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
        w = max(1, round(crop.shape[1] * PIECE_SCALE))
        h = max(1, round(crop.shape[0] * PIECE_SCALE))
        Image.fromarray(crop).resize((w, h), Image.LANCZOS).save(
            OUT + f'stave-{i}.webp', quality=88, alpha_quality=100, method=6)
        print(f'stave-{i}.webp: {w} x {h}')


if __name__ == '__main__':
    things()
    staves()
