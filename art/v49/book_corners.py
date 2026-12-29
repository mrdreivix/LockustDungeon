"""The ornaments in the outer corners of the book's pages (a gem in a frame with sprigs of leaves),
to be drawn over the pages' writing: what scrolls goes under them.

The game draws them with the book's own picture (book-spread.webp on a wide screen, book-page.webp
on a phone), placed exactly over the page and cut out by a mask, so at rest they cannot be told
from it (the same pixels, drawn the same way). This script makes the two masks of each corner
(alpha only), from the empty book (src/assets/book/book-spread.webp, art/v47):

* corner-*-strokes.webp: the ornament's strokes, soft at their edges. Always over the writing.
* corner-*-patch.webp: the ornament with a patch of the page round it, soft at its edge. While the
  page is scrolled it hides what passes under the ornament.

The strokes are what is darker than the paper round them (or coloured: the gem), inside an
outline of the ornament's two arms (the edges of the pages and the margin lines are not part of
it), the leaves' insides filled; the patch is the strokes closed over the gaps between leaves and
stems, grown and blurred.

The phone's single page has the same corners: its left part is the spread as it is, its right
part the spread from x 2015 placed at x 795 (x - 1220). It prints each corner's box.

Run from the repository root: python3 art/v49/book_corners.py (OpenCV, Pillow, numpy).
"""
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

BOOK = Path('src/assets/book')
SPREAD = np.array(Image.open(BOOK / 'book-spread.webp').convert('RGBA')).astype(np.float32)
RGB, ALPHA = SPREAD[..., :3], SPREAD[..., 3]
LUMA = RGB.mean(-1)
PAPER = cv2.medianBlur(np.clip(LUMA, 0, 255).astype(np.uint8), 51).astype(np.float32)
SATURATION = RGB.max(-1) - RGB.min(-1)
PHONE_SHIFT = 1220  # the phone page's right part: the spread moved this far left

# each ornament's outline: its two arms (x0, y0, x1, y1), in the spread's pixels
CORNERS = {
    'tl': [(117, 60, 290, 130), (117, 60, 172, 250)],
    'tr': [(2228, 60, 2360, 122), (2314, 60, 2360, 246)],
    'bl': [(118, 1194, 172, 1388), (118, 1318, 292, 1388)],
    # (not the stub of the old page number's line at x 2182-2197, y 1342-1346)
    'br': [(2314, 1194, 2364, 1388), (2200, 1318, 2364, 1388), (2184, 1350, 2200, 1388)],
}


def strokes(arms):
    """The ornament: its strokes (hard, for the patch) and how much each pixel is a stroke (soft:
    how much darker than the paper it is, or how coloured)."""
    inside = np.zeros(LUMA.shape, np.uint8)
    for x0, y0, x1, y1 in arms:
        inside[y0:y1, x0:x1] = 1
    darker = PAPER - LUMA
    ink = ((darker > 34) | ((SATURATION > 70) & (LUMA < 230))) & (ALPHA > 250) & (inside == 1)
    ink = ink.astype(np.uint8)
    count, labels, stats, _ = cv2.connectedComponentsWithStats(ink, 8)
    for label in range(1, count):
        if stats[label][4] < 20:
            ink[labels == label] = 0
    # the leaves are outlines filled with a light colour: filled (small holes only)
    holes = np.zeros_like(ink)
    contours, hierarchy = cv2.findContours(ink, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    for contour, (_, _, _, parent) in zip(contours, hierarchy[0]):
        if parent >= 0 and cv2.contourArea(contour) < 600:
            cv2.drawContours(holes, [contour], -1, 1, -1)
    near = cv2.dilate(ink, disc(1)).astype(np.float32)
    soft = np.maximum(np.clip((darker - 14) / 26, 0, 1), np.clip((SATURATION - 45) / 40, 0, 1)) * near
    solid = cv2.erode(ink, disc(1)) | holes
    return ink | holes, np.maximum(soft, cv2.GaussianBlur(solid.astype(np.float32), (0, 0), 0.6))


def disc(radius):
    return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * radius + 1, 2 * radius + 1))


def corner(name, arms):
    ink, ink_alpha = strokes(arms)
    # the patch: gaps closed, holes filled, grown, softened
    closed = cv2.morphologyEx(ink, cv2.MORPH_CLOSE, disc(12))
    contours, _ = cv2.findContours(closed, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    filled = np.zeros_like(closed)
    cv2.drawContours(filled, contours, -1, 1, -1)
    grown = cv2.dilate(filled, disc(10)).astype(np.float32)
    patch = np.clip(cv2.GaussianBlur(grown, (0, 0), 5) * 1.6, 0, 1)
    patch = np.maximum(patch, ink_alpha)
    ys, xs = np.nonzero(patch > 0.004)
    x0, y0, x1, y1 = xs.min() - 2, ys.min() - 2, xs.max() + 3, ys.max() + 3
    for suffix, alpha in (('patch', patch), ('strokes', ink_alpha)):
        mask = np.zeros((y1 - y0, x1 - x0, 4), np.uint8)
        mask[..., 3] = np.clip(alpha[y0:y1, x0:x1] * 255, 0, 255)
        Image.fromarray(mask, 'RGBA').save(BOOK / f'corner-{name}-{suffix}.webp', lossless=True, method=6)
    phone_x = x0 if name in ('tl', 'bl') else x0 - PHONE_SHIFT
    print(f"corner-{name}: --x {x0}; --y {y0}; --w {x1 - x0}; --h {y1 - y0}; --px {phone_x} (on the phone page)")


def main():
    for name, arms in CORNERS.items():
        corner(name, arms)


if __name__ == '__main__':
    main()
