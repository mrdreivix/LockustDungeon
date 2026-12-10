"""Cuts the alchemist's book out of the player's design (docs/ksiega-alchemika.jpg, 2336 × 1752):

    python3 art/v26/book_assets.py docs/ksiega-alchemika.jpg OUT_DIR

Needs Python 3 with numpy, opencv-python and Pillow. Writes into OUT_DIR (WebP):

    book-spread.webp  the open book, empty: binding, gold corners, page edges, flourishes, spine,
                      inkwell and ribbon on clean paper (2216 × 1515 px). The game stretches it
                      around its two pages as a 9-slice border image, slices 264 332 360 332.
    book-page.webp    the same as a single page, for phones (1340 × 1515 px, the same slices):
                      the outer halves of both pages joined, the sides straightened so they
                      stretch well.
    note.webp         the sticky note, empty, with its torn edges, curled corner and shadow
                      (a 9-slice too, slices 52 44 68 32).

How the book is emptied: the cards, headings and tabs are cut away and the paper is filled in
with the tone of the clean paper at their edges (normalised convolution, fading into the paper
between the cards); the flourishes and the inkwell are put back by transferring how much they
darken the old paper. The right-hand gold corners were half hidden by the tabs, so they are the
left-hand ones mirrored (the book is symmetric about the spine). Outside the book everything is
transparent, its shadow kept as shadow.
"""
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

LUMA = np.array([0.114, 0.587, 0.299], np.float32)  # BGR
PAPER = np.array([221, 239, 247], np.float32)  # the paper between the cards (BGR)
BACKGROUND = np.array([219, 236, 246], np.float32)  # the design's page behind the book (BGR)
SHADOW_INK = np.array([30, 45, 70], np.float32)  # the colour shadows are kept in (BGR)

# the inside of both pages and the column of tabs (x0, y0, x1, y1); the rules at the top of the
# pages and the margin lines stay
LEFT_PAGE = (222, 330, 1142, 1600)
RIGHT_PAGE = (1200, 330, 2118, 1602)
# under the tabs: the page edges (to x 2216) and the leather (to 2246); the cover's outer edge
# beyond stays as drawn
TABS = (2140, 336, 2246, 1556)
EDGES_END = 2216
EDGE_FADE = 16  # rows over which the rebuilt edges fade into the drawn ones, at both ends

# the decorations inside them, put back on the new paper (box, median size for the old paper)
DECORATIONS = [
    ((198, 295, 392, 470), 41),  # flourish, top left (above the first card)
    ((198, 470, 250, 494), 41),  # …and its vine down the margin
    ((195, 1380, 250, 1602), 41),  # flourish, bottom left: the vine up the margin
    ((195, 1510, 378, 1602), 41),  # …and the leaves under the last card
    ((1955, 296, 2172, 452), 41),  # flourish and moon, top right (above the deck)
    ((2104, 452, 2172, 502), 41),  # …and its vine beside the deck
    ((2084, 1436, 2172, 1604), 41),  # flourish, bottom right: the vine up the margin
    ((1956, 1506, 2172, 1604), 41),  # …and the leaves under the last card
    ((1008, 1520, 1068, 1600), 151),  # the inkwell
    ((1066, 1502, 1100, 1600), 151),  # the quill, under the sticky note's shadow
    ((1100, 1484, 1142, 1600), 151),  # …and its tip
]

BOOK = (60, 226, 2276, 1741)  # the book with its shadow and the ribbon
SLICE_TOP, SLICE_BOTTOM = 264, 360
PAGE_CUT = 700  # how much of each page's outer side the single page keeps


def grain(height, width, seed, level):
    rng = np.random.default_rng(seed)
    noise = cv2.GaussianBlur(rng.normal(0, 1, (height, width)).astype(np.float32), (0, 0), 0.8)
    return noise * (level / max(float(np.std(noise)), 1e-6))


def corner_alpha(region):
    """The gold corner plate (with its dark outline) in a region, as a soft 0…1 mask."""
    b, g, r = region[..., 0], region[..., 1], region[..., 2]
    m = ((r > 145) & ((r - b) > 80) & (b < 108) & (g > 0.64 * r)).astype(np.uint8) * 255
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((11, 11), np.uint8))
    count, labels, stats, _ = cv2.connectedComponentsWithStats(m)
    biggest = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    m = np.where(labels == biggest, 255, 0).astype(np.uint8)
    holes = 255 - m
    count, labels, stats, _ = cv2.connectedComponentsWithStats(holes)
    for i in range(1, count):
        x, y, w, h, _ = stats[i]
        if x > 0 and y > 0 and x + w < m.shape[1] and y + h < m.shape[0]:
            m[labels == i] = 255  # the rivet
    m = cv2.dilate(m, np.ones((7, 7), np.uint8))
    return cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), 1.2)


def empty_book(design):
    """The design with the book's contents and tabs taken away, at full size (BGR)."""
    img = design.astype(np.float32)
    H, W = img.shape[:2]
    mask = np.zeros((H, W), np.uint8)
    lum = img @ LUMA
    for x0, y0, x1, y1 in (LEFT_PAGE, RIGHT_PAGE, TABS):
        mask[y0:y1, x0:x1] = 255
    known = mask == 0

    # new paper: the clean paper's tone carried in from the edges (no lines, shadows, spine)
    background = cv2.medianBlur(lum.astype(np.uint8), 31).astype(np.float32)
    clean = known & (lum > 214) & (lum > background - 5)
    weight = clean.astype(np.float32)
    num = cv2.GaussianBlur(img * weight[..., None], (0, 0), 40)
    den = cv2.GaussianBlur(weight, (0, 0), 40)[..., None]
    paper = (num + PAPER * 0.015) / (den + 0.015)
    noise = grain(H, W, 7, 1.1)
    paper += noise[..., None]

    # the decorations, put back: their darkening of the old paper, transferred
    for (x0, y0, x1, y1), size in DECORATIONS:
        region = img[y0:y1, x0:x1]
        pad = size // 2 + 2
        big = cv2.copyMakeBorder(region.astype(np.uint8), pad, pad, pad, pad, cv2.BORDER_REFLECT)
        old_paper = cv2.medianBlur(big, size)[pad:-pad, pad:-pad].astype(np.float32)
        ratio = region / np.maximum(old_paper, 1)
        # the paper in the box is the norm (1); only clearly darker strokes are carried over
        ratio /= np.percentile(ratio, 70, axis=(0, 1))
        ratio = np.clip(ratio, 0, 1)
        strength = np.clip((1 - ratio.min(axis=2, keepdims=True) - 0.025) / 0.05, 0, 1)
        paper[y0:y1, x0:x1] *= 1 - strength * (1 - ratio)

    # the right edge under the tabs. The page edges: the rows just above the first tab and just
    # below the last one, blended down the side — so they meet the curved edges at both corners
    # without a seam. The leather: a clean row between two tabs.
    x0, y0, x1, y1 = TABS
    top = img[y0:y0 + 4, x0:EDGES_END].mean(axis=0)
    bottom = img[y1 - 4:y1, x0:EDGES_END].mean(axis=0)
    leather = img[748:751, EDGES_END:x1].mean(axis=0)
    for y in range(y0, y1):
        t = (y - y0) / (y1 - 1 - y0)
        edges = top * (1 - t) + bottom * t + noise[y, x0:EDGES_END, None] * 0.8
        # at both ends the drawn edges (still clear of the tabs there) fade into the rebuilt ones
        keep = max(0.0, 1 - (y - y0) / EDGE_FADE, 1 - (y1 - 1 - y) / EDGE_FADE)
        paper[y, x0:EDGES_END] = img[y, x0:EDGES_END] * keep + edges * (1 - keep)
        paper[y, EDGES_END:x1] = leather + noise[y, EDGES_END:x1, None] * 0.8

    # the right-hand gold corners, half hidden by the tabs: the left-hand ones, mirrored
    for y0, y1 in ((225, 470), (1468, 1712)):
        x0, x1 = 60, 300
        left = img[y0:y1, x0:x1]
        alpha = corner_alpha(left)[:, ::-1, None]
        X0, X1 = W - x1, W - x0
        paper[y0:y1, X0:X1] = paper[y0:y1, X0:X1] * (1 - alpha) + left[:, ::-1] * alpha
        mask[y0:y1, X0:X1] = np.maximum(mask[y0:y1, X0:X1], (alpha[..., 0] * 255).astype(np.uint8))

    # outside what was rebuilt the drawing stays as it was, so the soft edge of the rebuilt
    # parts blends them with the drawing itself (not with the paper fill)
    paper[mask == 0] = img[mask == 0]
    soft = cv2.GaussianBlur(mask.astype(np.float32) / 255, (0, 0), 2)[..., None]
    return np.clip(img * (1 - soft) + paper * soft, 0, 255).astype(np.uint8)


def cut_out(crop):
    """The book in its crop on a transparent background, its shadow kept as shadow (BGRA)."""
    crop = crop.astype(np.float32)
    h, w = crop.shape[:2]
    lum = crop @ LUMA
    near = (np.abs(crop - BACKGROUND).max(axis=2) < 26).astype(np.uint8)
    flood = np.zeros((h + 2, w + 2), np.uint8)
    for seed in ((0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1), (w // 2, h - 1), (w // 2, 0)):
        if near[seed[1], seed[0]]:
            cv2.floodFill(near, flood, seed, 2)
    outside = near == 2
    shade = np.clip((float(BACKGROUND @ LUMA) - lum) / float(BACKGROUND @ LUMA) * 2.2, 0, 0.6)
    alpha = cv2.GaussianBlur(np.where(outside, shade, 1.0).astype(np.float32), (0, 0), 0.7)
    rgb = np.where(outside[..., None], SHADOW_INK, crop)
    return np.dstack([rgb, alpha * 255]).clip(0, 255).astype(np.uint8)


def single_page(spread):
    """One page: the outer side of the left page joined to the outer side of the right one."""
    h, w = spread.shape[:2]
    left = spread[:, :PAGE_CUT].astype(np.float32)
    right = spread[:, w - PAGE_CUT:].astype(np.float32)
    blend = 60
    page = np.concatenate([left[:, :PAGE_CUT - blend // 2], right[:, blend // 2:]], axis=1)
    ramp = np.linspace(0, 1, blend, dtype=np.float32)[None, :, None]
    page[:, PAGE_CUT - blend:PAGE_CUT] = left[:, PAGE_CUT - blend:] * (1 - ramp) + right[:, :blend] * ramp
    # on a phone the sides stretch a lot: they keep only what stretches well (page edges and
    # leather, from one clean row — no loose sheet, no sparkle), faded in and out
    top, bottom, fade = 232, SLICE_BOTTOM, 28
    for x0, x1 in ((0, 200), (page.shape[1] - 200, page.shape[1])):
        profile = page[1078:1083, x0:x1].mean(axis=0)
        for y in range(top, h - bottom):
            t = min(1.0, (y - top) / fade, (h - bottom - 1 - y) / fade)
            page[y, x0:x1] = page[y, x0:x1] * (1 - t) + profile * t
    return page.clip(0, 255).astype(np.uint8)


def sticky_note(design):
    """The sticky note, empty (no pin, no words), on a transparent background (BGRA)."""
    x0, y0, x1, y1 = 660, 1014, 1110, 1500
    note = design[y0:y1, x0:x1].astype(np.float32)
    h, w = note.shape[:2]

    # the pin: the torn top edge beside it, copied over (the edge runs on)
    note[0:86, 205:290] = note[0:86, 120:205]

    # the words: filled with the note's own paper, carried in from around them
    words = np.zeros((h, w), np.uint8)
    words[70:322, 55:405] = 255
    b, g, r = note[..., 0], note[..., 1], note[..., 2]
    lum = note @ LUMA
    weight = ((words == 0) & ((r - b) > 42) & (lum > 205)).astype(np.float32)
    colour = (note * weight[..., None]).reshape(-1, 3).sum(0) / max(float(weight.sum()), 1)
    num = cv2.GaussianBlur(note * weight[..., None], (0, 0), 28)
    den = cv2.GaussianBlur(weight, (0, 0), 28)[..., None]
    fill = (num + colour * 0.02) / (den + 0.02) + grain(h, w, 3, 1.2)[..., None]
    soft = cv2.GaussianBlur(words.astype(np.float32) / 255, (0, 0), 2)[..., None]
    note = note * (1 - soft) + fill * soft

    # what is note: everything reached from the border without crossing it is outside
    b, g, r = note[..., 0], note[..., 1], note[..., 2]
    paper_like = ((r - b) <= 50).astype(np.uint8)
    flood = np.zeros((h + 2, w + 2), np.uint8)
    for seed in ((0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1), (w // 2, 0), (0, h // 2),
                 (w - 1, h // 2), (w // 2, h - 1)):
        if paper_like[seed[1], seed[0]] == 1:
            cv2.floodFill(paper_like, flood, seed, 2)
    m = np.where(paper_like == 2, 0, 255).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    inside = cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), 0.8)

    # its shadow on the page, as shadow
    lum = note @ LUMA
    page_lum = float(PAPER @ LUMA)
    shade = np.clip((page_lum - lum) / page_lum * 2.4, 0, 0.5)
    alpha = np.maximum(inside, shade * (1 - inside))
    rgb = note * inside[..., None] + SHADOW_INK * (1 - inside[..., None])
    rgba = np.dstack([rgb, alpha * 255]).clip(0, 255).astype(np.uint8)
    ys, xs = np.nonzero(alpha > 0.02)
    return rgba[max(0, ys.min() - 2):ys.max() + 3, max(0, xs.min() - 2):xs.max() + 3]


def save_webp(bgra, path):
    rgba = cv2.cvtColor(bgra, cv2.COLOR_BGRA2RGBA)
    Image.fromarray(rgba).save(path, 'WEBP', quality=80, method=6, alpha_quality=90)


def main():
    source, out = Path(sys.argv[1]), Path(sys.argv[2])
    out.mkdir(parents=True, exist_ok=True)
    design = cv2.imread(str(source))
    book = empty_book(design)
    x0, y0, x1, y1 = BOOK
    spread = cut_out(book[y0:y1, x0:x1])
    save_webp(spread, out / 'book-spread.webp')
    save_webp(single_page(spread), out / 'book-page.webp')
    save_webp(sticky_note(design), out / 'note.webp')
    for name in ('book-spread.webp', 'book-page.webp', 'note.webp'):
        print(name, (out / name).stat().st_size, 'bytes')


if __name__ == '__main__':
    main()
