"""Schowek kwatermistrza, a room to search, from the player's two pictures of it.

Sources in docs/komnaty/kwatermistrz/: the vaulted store with racks of barrels, shelves, sacks, a
wheelbarrow and a desk with a ledger, painted twice — pokoj-z-rzeczami.webp with an old barrel by
the wheelbarrow and an iron-bound chest in front, and pokoj.webp the same without those two. The
room without them is the picture to dig in; our own barrel and crate (art/v43, art/v42) stand where
those stood.

* src/assets/quartermaster/room.webp: the room without the two things, as it is (864 x 1152);
* it prints where the barrel and the chest stood (where the two pictures differ) and the spots
  that put our barrel and crate there (for sceneArt.ts): each thing's first stage is set on the
  same middle and floor line, and scaled to the mean of the width and height ratios, since our
  things are not drawn in the same proportions.

Run from the repository root: python3 art/v44/quartermaster_assets.py (OpenCV, Pillow, numpy).
"""
import cv2
import numpy as np
from PIL import Image

SRC = 'docs/komnaty/kwatermistrz/'
OUT = 'src/assets/quartermaster/'
ART = 'src/assets/storeroom/'
# which of our things stands in for each removed one, nearest the top of the picture first
STAND_INS = [('barrel', 'barrel-0.webp', 'beczka'), ('crate', 'crate-0.webp', 'skrzynia')]


def removed_boxes(without, with_things):
    """The boxes (x0, y0, x1, y1) of what is only in the second picture, top first."""
    diff = cv2.absdiff(without, with_things).max(axis=2)
    mask = (diff > 40).astype(np.uint8)
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    count, labels, stats, _ = cv2.connectedComponentsWithStats(mask, connectivity=8)
    boxes = []
    for label in range(1, count):
        if stats[label][4] < 2000:  # specks of the pictures' compression
            continue
        # its outline filled (where it looked like what stood behind it, it did not differ), then
        # its edges: the columns and rows well into it, not the shadow it cast on things beside it
        contours, _ = cv2.findContours((labels == label).astype(np.uint8), cv2.RETR_EXTERNAL,
                                       cv2.CHAIN_APPROX_SIMPLE)
        part = np.zeros(mask.shape, np.uint8)
        cv2.drawContours(part, contours, -1, 1, thickness=-1)
        cols = part.sum(axis=0)
        rows = part.sum(axis=1)
        xs = np.nonzero(cols >= 0.3 * cols.max())[0]
        ys = np.nonzero(rows >= 0.25 * rows.max())[0]
        boxes.append((int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1))
    return sorted(boxes, key=lambda box: box[1])


def drawn_box(path):
    """Where the thing is drawn in its picture (shares of it), and the picture's size."""
    alpha = np.array(Image.open(path).convert('RGBA'))[..., 3]
    ys, xs = np.nonzero(alpha > 40)
    h, w = alpha.shape
    return (xs.min() / w, ys.min() / h, (xs.max() + 1) / w, (ys.max() + 1) / h), (w, h)


def main():
    without = Image.open(SRC + 'pokoj.webp').convert('RGB')
    with_things = Image.open(SRC + 'pokoj-z-rzeczami.webp').convert('RGB')
    without.save(OUT + 'room.webp', quality=86, method=6)
    W, H = without.size
    print(f'room.webp: {W} x {H}')

    boxes = removed_boxes(np.array(without), np.array(with_things))
    assert len(boxes) == len(STAND_INS), boxes
    for (look, art, name), (x0, y0, x1, y1) in zip(STAND_INS, boxes):
        (fx0, fy0, fx1, fy1), (lw, lh) = drawn_box(ART + art)
        rw, rh = x1 - x0, y1 - y0
        # our thing's picture box, its width in the room's pixels
        by_width = rw / (fx1 - fx0)
        by_height = rh / ((fy1 - fy0) * lh / lw)
        bw = (by_width * by_height) ** 0.5
        bh = bw * lh / lw
        x = ((x0 + x1) / 2 - ((fx0 + fx1) / 2 - 0.5) * bw) / W
        y = (y1 + (1 - fy1) * bh) / H
        print(f'{name} stood at x {x0}-{x1}, y {y0}-{y1}: '
              f"{{ id: '{look}', look: '{look}', x: {x:.3f}, y: {y:.3f}, w: {bw / W:.3f} }}")


if __name__ == '__main__':
    main()
