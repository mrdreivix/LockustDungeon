"""Cuts the pile of pinned notes out of the player's example (docs/sterta-notatek.jpg, 2464 × 1660):

    python3 art/v27/note_pile.py docs/sterta-notatek.jpg OUT_DIR

Needs Python 3 with numpy, scipy, opencv-python and Pillow. Writes into OUT_DIR (WebP, both
583 × 404 px, a quarter of the example, so 2 px of picture to 1 px of the page):

    note-pile.webp  the three sheets lying on one another, empty (no pin, no words), on a
                    transparent background. The game stretches it around the quick notes as a
                    9-slice border image, slices 56 134 105 37.
    note-top.webp   the top sheet alone, with its curled corner, in the same place on the same
                    canvas (so with the same slices it lies exactly over the pile's top sheet):
                    the sheet that goes to the bottom of the pile when the player clicks through.

How it is emptied: the pin's shaft crosses the two top edges, so the strip under it is rebuilt
column by column, morphing between the clean columns on both sides (the edges run on where they
should, the back sheet's edge rising away from the top sheet's). The words and icons are boxes
of the top sheet's paper, filled with its own tone carried in from around them. The pile is
what cannot be reached from the border without crossing an edge line; on the right, where the
shadow is as dark as a line, it ends at the outermost thin line (a black-hat filter tells lines
from shadow). The back sheet's top corners run a little past the example's top edge: their
outlines are drawn on above it. No shadow is kept: the game casts its own.
"""
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image
from scipy.ndimage import maximum_filter1d, median_filter, uniform_filter1d

LUMA = np.array([0.114, 0.587, 0.299], np.float32)  # BGR
INK = np.array([115, 155, 180], np.float32)  # the brown of the paper edges (BGR)

PIN_STRIP = (1212, 1398, 220)  # x0, x1, height: the pin and its shadow
# where the edge lines cross the strip's two sides (y): the back sheet's, the top sheet's
PIN_EDGES_LEFT = (93, 104)
PIN_EDGES_RIGHT = (80, 104)
WORDS = [(185, 255, 1625, 445), (180, 495, 805, 765)]  # heading with its icon; the note's line
TOP_MIDDLE = (1200, 900)  # a point on the top sheet's paper
# the curled corner's outer edge, roughly (traced exactly from the image)
CURL_X = [1860, 1910, 1960, 2010, 2060, 2110, 2160, 2210, 2255]
CURL_Y = [1462, 1455, 1440, 1420, 1395, 1360, 1315, 1250, 1197]
# the back sheet's top corners, cut off by the example's top: the outline's centre line
CORNERS = [
    [(262, 9), (240, 6), (222, 1), (210, -3), (201, 3), (198, 16)],
    [(2200, 8), (2222, 1), (2240, -3), (2252, -4), (2260, 2), (2263, 18)],
]
PAD = 12  # rows added above the example for them
CROP = (54, -PAD, 2386, 1604)  # x0, y0, x1, y1 in the example's coordinates
SCALE = 0.25


def grain(height, width, seed, level):
    rng = np.random.default_rng(seed)
    noise = cv2.GaussianBlur(rng.normal(0, 1, (height, width)).astype(np.float32), (0, 0), 0.8)
    return noise * (level / max(float(np.std(noise)), 1e-6))


def flood_from_border(free):
    """What can be reached from the image's border through `free` pixels."""
    h, w = free.shape
    free = free.astype(np.uint8).copy()
    flood = np.zeros((h + 2, w + 2), np.uint8)
    for x in range(0, w, 8):
        for y in (0, h - 1):
            if free[y, x] == 1:
                cv2.floodFill(free, flood, (x, y), 2)
    for y in range(0, h, 8):
        for x in (0, w - 1):
            if free[y, x] == 1:
                cv2.floodFill(free, flood, (x, y), 2)
    return free == 2


def biggest(mask):
    count, labels, stats, _ = cv2.connectedComponentsWithStats(mask.astype(np.uint8))
    return labels == 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))


def remove_pin(img):
    """The strip under the pin, morphed column by column between its clean sides."""
    x0, x1, h = PIN_STRIP
    left = img[0:h, x0 - 8:x0 - 2].mean(axis=1)
    right = img[0:h, x1 + 2:x1 + 8].mean(axis=1)
    keys_left = [0, *PIN_EDGES_LEFT, h - 1]
    keys_right = [0, *PIN_EDGES_RIGHT, h - 1]
    ys = np.arange(h, dtype=np.float32)
    out = img.copy()
    for x in range(x0, x1):
        t = (x - x0) / (x1 - 1 - x0)
        keys = [a * (1 - t) + b * t for a, b in zip(keys_left, keys_right)]
        from_left = np.interp(ys, keys, keys_left)
        from_right = np.interp(ys, keys, keys_right)
        col_left = np.stack([np.interp(from_left, ys, left[:, c]) for c in range(3)], 1)
        col_right = np.stack([np.interp(from_right, ys, right[:, c]) for c in range(3)], 1)
        out[0:h, x] = col_left * (1 - t) + col_right * t
    out[0:h, x0:x1] += grain(h, x1 - x0, 5, 1.0)[..., None]
    return out


def edge_lines(img, darkest=200, warmth=25):
    lum = img @ LUMA
    return (lum < darkest) & ((img[..., 2] - img[..., 0]) > warmth)


def top_paper(img):
    """The top sheet's paper: reached from its middle without crossing an edge line."""
    free = (~edge_lines(img)).astype(np.uint8)
    h, w = free.shape
    flood = np.zeros((h + 2, w + 2), np.uint8)
    cv2.floodFill(free, flood, TOP_MIDDLE, 2)
    paper = free == 2
    # holes (the words, before they are cleared) belong to it
    holes = ~paper & ~flood_from_border(~paper)
    return paper | holes


def clear_words(img):
    h, w = img.shape[:2]
    words = np.zeros((h, w), np.uint8)
    for x0, y0, x1, y1 in WORDS:
        words[y0:y1, x0:x1] = 1
    weight = (top_paper(img) & (words == 0)).astype(np.float32)
    num = cv2.GaussianBlur(img * weight[..., None], (0, 0), 36)
    den = cv2.GaussianBlur(weight, (0, 0), 36)[..., None]
    fill = num / np.maximum(den, 1e-4) + grain(h, w, 3, 1.1)[..., None]
    soft = cv2.GaussianBlur(words.astype(np.float32), (0, 0), 4)[..., None]
    return img * (1 - soft) + fill * soft


def pile_mask(img):
    pile = biggest(~flood_from_border(~edge_lines(img, darkest=185, warmth=30)))
    # on the right the shadow is as dark as a line: the pile ends at the outermost thin line
    lum = (img @ LUMA).clip(0, 255).astype(np.uint8)
    thin = cv2.morphologyEx(
        lum, cv2.MORPH_BLACKHAT, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (41, 41))
    )
    h = img.shape[0]
    edge = np.full(h, -1)
    for y in range(h):
        xs = np.nonzero(thin[y, 2200:2396] > 20)[0]
        if xs.size:
            edge[y] = 2200 + xs.max()
    edge = median_filter(maximum_filter1d(edge, 13), size=31)
    for y in range(h):
        pile[y, (edge[y] + 3 if edge[y] >= 0 else 2300):] = False
    return biggest(pile)


def top_mask(img, pile):
    sheet = cv2.dilate(
        top_paper(img).astype(np.uint8),
        cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (39, 39)),
    )
    # the curled corner: up to the outer side of its edge line, traced in every fourth column
    lum = img @ LUMA
    traced = []
    for x in range(1866, 2252, 4):
        y = int(np.interp(x, CURL_X, CURL_Y))
        column = lum[y - 22:y + 23, x - 1:x + 2].mean(axis=1)
        traced.append((x, y - 22 + int(np.argmin(column)) + 8))
    traced = np.array(traced)
    traced[:, 1] = uniform_filter1d(traced[:, 1].astype(float), 5).round().astype(int)
    outline = [(2030, 1222), (2160, 1226), (2240, 1188), (2266, 1180), (2266, 1196)]
    outline += [tuple(p) for p in traced[::-1]] + [(1850, 1478), (1850, 1420), (1990, 1300)]
    curl = np.zeros_like(sheet)
    cv2.fillPoly(curl, [np.array(outline, np.int32)], 1)
    return (sheet.astype(bool) | curl.astype(bool)) & pile


def add_top_corners(img, pile):
    """Room above the example, with the back sheet's top corners drawn on in it. Returns the
    picture and the pile's coverage (0…1)."""
    h, w = img.shape[:2]
    ink = np.zeros((h + PAD, w), np.uint8)
    for line in CORNERS:
        points = (np.array(line, np.float32) + [0, PAD]) * 16
        cv2.polylines(ink, [points.astype(np.int32)], False, 255, 12, cv2.LINE_AA, shift=4)
    ink[PAD:] = 0  # below the old top edge the drawing stays as it was
    img = np.concatenate([np.tile(INK, (PAD, w, 1)), img])
    coverage = np.concatenate([np.zeros((PAD, w), np.float32), pile.astype(np.float32)])
    return img, np.maximum(coverage, ink.astype(np.float32) / 255)


def export(img, coverage, path):
    """The crop at a quarter size, transparent where nothing covers it (no fringe from outside)."""
    x0, y0, x1, y1 = CROP
    img = img[y0 + PAD:y1 + PAD, x0:x1]
    alpha = coverage[y0 + PAD:y1 + PAD, x0:x1].astype(np.float32)
    size = (round((x1 - x0) * SCALE), round((y1 - y0) * SCALE))
    small_alpha = cv2.resize(alpha, size, interpolation=cv2.INTER_AREA)
    small = cv2.resize(img * alpha[..., None], size, interpolation=cv2.INTER_AREA)
    small = small / np.maximum(small_alpha, 1e-4)[..., None]
    rgba = np.dstack([small[..., ::-1], small_alpha * 255]).clip(0, 255).astype(np.uint8)
    Image.fromarray(rgba).save(path, 'WEBP', quality=90, method=6, alpha_quality=90)


def main():
    source, out = Path(sys.argv[1]), Path(sys.argv[2])
    out.mkdir(parents=True, exist_ok=True)
    img = clear_words(remove_pin(cv2.imread(str(source)).astype(np.float32)))
    pile = pile_mask(img)
    top = top_mask(img, pile)
    padded, pile = add_top_corners(img, pile)
    top = np.concatenate([np.zeros((PAD, img.shape[1]), np.float32), top.astype(np.float32)])
    export(padded, pile, out / 'note-pile.webp')
    export(padded, top, out / 'note-top.webp')
    for name in ('note-pile.webp', 'note-top.webp'):
        print(name, Image.open(out / name).size, (out / name).stat().st_size, 'bytes')


if __name__ == '__main__':
    main()
