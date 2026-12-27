"""Zapomniany skład, a test room to dig through, from the player's pictures in docs/komnaty/sklad/.

The player drew the room (tlo: a vaulted storeroom with crates, barrels, ladders and a dark
passage), a pile of bricks in four stages, from the tallest to a ring of stones on dug-up earth
(sterta-0 … sterta-3), and twelve frames of a puff of dust on one sheet (kurz: 4 × 3 frames, each
with its number under it). Out of them come:

* src/assets/storeroom/room.webp: the room, without the top of its vault;
* src/assets/storeroom/bricks-0.webp … bricks-3.webp: the four piles, all cut by the same box
  (the box around all four), so that they stand on the same spot when they swap;
* src/assets/storeroom/dust.webp: the twelve frames of dust in a row, without their numbers.

It prints the sizes and where the piles' ground lies in their box (for SearchScene.tsx).

Run from the repository root: python3 art/v40/storeroom_assets.py (Pillow, numpy).
"""
import numpy as np
from PIL import Image

SRC = 'docs/komnaty/sklad/'
OUT = 'src/assets/storeroom/'
# the room without the top tenth of its vault, this wide
ROOM_TOP = 0.10
ROOM_W = 900
PILE_W = 560
FRAME_W = 300
# the frames sit on a 4 × 3 grid of square cells, with the frame's number in the cell's last tenth
COLS, ROWS = 4, 3
FRAME_CUT = 0.9


def main():
    room = Image.open(SRC + 'tlo.webp').convert('RGB')
    top = round(room.height * ROOM_TOP)
    room = room.crop((0, top, room.width, room.height))
    room = room.resize((ROOM_W, round(room.height * ROOM_W / room.width)), Image.LANCZOS)
    room.save(OUT + 'room.webp', quality=80, method=6)
    print(f'room.webp: {room.width} x {room.height}')

    piles = [Image.open(SRC + f'sterta-{i}.webp').convert('RGBA') for i in range(4)]
    boxes = []
    for pile in piles:
        ys, xs = np.nonzero(np.asarray(pile)[..., 3] > 8)
        boxes.append((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    pad = 6
    box = (
        max(0, min(b[0] for b in boxes) - pad),
        max(0, min(b[1] for b in boxes) - pad),
        min(piles[0].width, max(b[2] for b in boxes) + pad),
        min(piles[0].height, max(b[3] for b in boxes) + pad),
    )
    scale = PILE_W / (box[2] - box[0])
    size = (PILE_W, round((box[3] - box[1]) * scale))
    for i, pile in enumerate(piles):
        pile.crop(box).resize(size, Image.LANCZOS).save(
            OUT + f'bricks-{i}.webp', quality=86, alpha_quality=100, method=6)
    # the dug-up ring's earth: where the ground of the piles is, as shares of their box
    ring = np.asarray(piles[3].crop(box))[..., 3] > 8
    ys, xs = np.nonzero(ring)
    print(f'bricks-*.webp: {size[0]} x {size[1]}; the ring of stones spans y {ys.min() / ring.shape[0]:.3f}'
          f'–{ys.max() / ring.shape[0]:.3f}, middle y {(ys.min() + ys.max()) / 2 / ring.shape[0]:.3f}')

    sheet = Image.open(SRC + 'kurz.webp').convert('RGBA')
    cell = sheet.width // COLS
    frame_h = round(cell * FRAME_CUT)
    frames = []
    for row in range(ROWS):
        for col in range(COLS):
            frames.append(sheet.crop((col * cell, row * cell, (col + 1) * cell, row * cell + frame_h)))
    fw, fh = FRAME_W, round(frame_h * FRAME_W / cell)
    strip = Image.new('RGBA', (fw * len(frames), fh), (0, 0, 0, 0))
    for i, frame in enumerate(frames):
        strip.paste(frame.resize((fw, fh), Image.LANCZOS), (i * fw, 0))
    strip.save(OUT + 'dust.webp', quality=85, alpha_quality=100, method=6)
    print(f'dust.webp: {len(frames)} frames of {fw} x {fh}')


if __name__ == '__main__':
    main()
