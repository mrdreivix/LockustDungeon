"""
Cuts the painted parts of the chest window out of the player's design (from Gemini):
docs/skrzynia-okno.jpg, 1817 × 2272 px.

    python3 art/v23/chest_window_assets.py docs/skrzynia-okno.jpg OUT_DIR [DEBUG_DIR]

Needs Python 3 with numpy, opencv-python and Pillow. Writes into OUT_DIR (WebP):

  for src/assets/sheet/ (the framed look of a sheet):
    frame.webp          the wooden frame with gold corners around empty parchment (a 9-slice
                        picture: corners of 120 px hold the brackets whole, the rest stretches)
    close.webp          the round golden button with the cross
    sparkles.webp       the two little sparkles after the title
    plaque.webp         the purple plaque: both ends with their brackets and a strip of plain
                        board between them, which the game stretches (a 9-slice picture;
                        src/ui/Plaque.tsx)
  for src/assets/chest/:
    chest.webp          the open chest full of treasure, beside the title
    space-free.webp     a free space: cream tile with gold edges and two sparkles
    space-filled.webp   the same tile without the sparkles, for a space with a thing in it
    space-locked.webp   a space that is not open yet: purple planks, iron corners, padlock;
                        the "po 13 h" on it is painted over (the game writes its own)

How: first the parchment is painted clean. Everything on it (and its soft shadow) is a hole,
which is filled as smoothly as possible from the paper around it (Laplace, coarse to fine), so
the shading of the paper stays and nothing else does; the flourishes in the corners of the ink
line are the clean top left one, mirrored. Then each part is cut where it differs from that
clean paper: opaque inside its outline, half-transparent where it only darkens the paper (soft
shadows, glows), with its colours un-mixed from the paper there — on the game's parchment it
looks the way it does on the design. Pass DEBUG_DIR for the clean paper and every part on green.
"""
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

SRC = Path(sys.argv[1])
OUT = Path(sys.argv[2])
DEBUG = Path(sys.argv[3]) if len(sys.argv) > 3 else None
OUT.mkdir(parents=True, exist_ok=True)
if DEBUG:
    DEBUG.mkdir(parents=True, exist_ok=True)

img = np.asarray(Image.open(SRC).convert('RGB')).astype(np.float32)
H, W = img.shape[:2]
assert (W, H) == (1817, 2272), 'measured on the 1817 × 2272 design'

LUMA = np.array([0.299, 0.587, 0.114], np.float32)


def luma(a: np.ndarray) -> np.ndarray:
    return a @ LUMA


def save_debug(name: str, a: np.ndarray) -> None:
    if DEBUG:
        Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(DEBUG / name)


# ----- measured on the design (pixels of the 1817 × 2272 picture) -----

# the parchment inside the wooden frame, and the faint ink line that runs around it
PARCHMENT = (77, 75, 1741, 2197)  # x0, y0, x1, y1 (exclusive)
# everything inside the ink line: here the design's content lies
INSIDE = (112, 112, 1704, 2160)
# the frame is cut as a 9-slice picture: corners this big hold the gold brackets whole
SLICE = 180

CHEST = (150, 150, 545, 575)
SPARKLES = (1128, 168, 1240, 306)
CLOSE = (1505, 115, 1712, 330)
CLOSE_COIN = (1607.3, 216.4, 82.8)  # centre and radius of the coin
PLAQUE = (112, 576, 1706, 908)
PLAQUE_LEFT_END = 250  # the left end with its gold brackets
PLAQUE_BOARD = (250, 430)  # plain board, no brackets and no text
PLAQUE_RIGHT_START = 1565  # the right end
PLAQUE_SLICE = (113, 132)  # top and bottom rows that hold the brackets (from the box's edges)
TILE_FREE = (112, 915, 521, 1335)  # first free space, row 1 (from just above its top edge)
TILE_LOCKED = (898, 1318, 1312, 1730)  # first locked space, row 2 ("po 13 h")
TILE_SPARKLES = ((346, 1016, 399, 1076), (242, 1143, 287, 1197))  # in the free space
TILE_TEXT = (1008, 1550, 1203, 1628)  # "po 13 h" on the locked space

# ----- the parchment without anything on it -----

lum = luma(img)
chroma = img.max(-1) - img.min(-1)
inside = np.zeros((H, W), bool)
inside[INSIDE[1] : INSIDE[3], INSIDE[0] : INSIDE[2]] = True

# Everything painted on the paper, with room for its soft shadow (most of it falls downwards).
# Each patch of "clearly not paper" stands for the box around it, so the cream middle of a
# space is left out too. Only the inside of the ink line can be painted over.
strong = ((lum < 205) | (chroma > 78)) & inside
holes = np.zeros((H, W), bool)
_, _, boxes, _ = cv2.connectedComponentsWithStats(strong.astype(np.uint8), 8)
for x, y, bw, bh, area in boxes[1:]:
    if area >= 4:
        holes[max(0, y - 10) : y + bh + 28, max(0, x - 16) : x + bw + 16] = True
# thin strips of paper between the spaces would stay lighter than the smooth fill: fill them too
holes = cv2.morphologyEx(holes.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((61, 61), np.uint8)) > 0
holes &= inside


def harmonic_fill(a: np.ndarray, hole: np.ndarray, iterations: int = 160) -> np.ndarray:
    """Fills `hole` as smoothly as possible from the pixels around it (Laplace, coarse to fine)."""
    h, w = hole.shape
    out = a.copy()
    if min(h, w) > 48:
        size = (w // 2, h // 2)
        small = cv2.resize(a, size, interpolation=cv2.INTER_AREA)
        small_hole = cv2.resize(hole.astype(np.float32), size, interpolation=cv2.INTER_AREA) > 0
        guess = harmonic_fill(small, small_hole, iterations)
        guess = cv2.resize(guess, (w, h), interpolation=cv2.INTER_LINEAR)
        out[hole] = guess[hole]
    else:
        # the coarsest level starts from the average paper and settles for long (it is tiny)
        out[hole] = a[~hole].mean(0)
        iterations = 4000
    cross = np.array([[0, 0.25, 0], [0.25, 0, 0.25], [0, 0.25, 0]], np.float32)
    for _ in range(iterations):
        average = cv2.filter2D(out, -1, cross, borderType=cv2.BORDER_REPLICATE)
        out[hole] = average[hole]
    return out


# only the paper inside the ink line takes part (the wood around it must not leak in)
paper = img.copy()
_x0, _y0, _x1, _y1 = INSIDE
paper[_y0:_y1, _x0:_x1] = harmonic_fill(img[_y0:_y1, _x0:_x1], holes[_y0:_y1, _x0:_x1])
save_debug('paper.png', paper)
save_debug('holes.png', holes.astype(np.float32) * 255)

distance = np.linalg.norm(img - paper, axis=-1)  # how much a pixel differs from the paper


# ----- cutting a painted part off the paper -----


def fill_holes(mask: np.ndarray) -> np.ndarray:
    """Everything enclosed by `mask`, as seen from the edges of the picture."""
    m = mask.astype(np.uint8)
    flood = np.pad(1 - m, 1, constant_values=1)
    holes = flood.copy()
    cv2.floodFill(holes, None, (0, 0), 2)
    enclosed = (holes == 1)[1:-1, 1:-1]
    return mask | enclosed


def cut(box, soft=(6.0, 70.0), solid_from=60.0, seal=5, main_only=False, reach=None) -> np.ndarray:
    """
    RGBA of the part inside `box`: opaque within its outline, soft where it only shades the
    paper. `main_only` keeps just the biggest piece (no bits of neighbours at the edges);
    `reach` limits the soft shadow to that many pixels around the opaque part.
    """
    x0, y0, x1, y1 = box
    p = img[y0:y1, x0:x1]
    b = paper[y0:y1, x0:x1]
    d = distance[y0:y1, x0:x1]
    alpha = np.clip((d - soft[0]) / (soft[1] - soft[0]), 0, 1)
    outline = d > solid_from
    outline = cv2.morphologyEx(
        outline.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((seal, seal), np.uint8)
    ).astype(bool)
    solid = fill_holes(outline)
    if main_only:
        _, labels, stats, _ = cv2.connectedComponentsWithStats(solid.astype(np.uint8), 8)
        biggest = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
        solid = labels == biggest
    if reach is not None:
        far = cv2.distanceTransform((~solid).astype(np.uint8), cv2.DIST_L2, 5)
        alpha = alpha * np.clip(1 - far / reach, 0, 1)
    alpha = np.where(solid, 1.0, alpha)
    safe = np.maximum(alpha, 1e-3)[..., None]
    colour = np.where(solid[..., None], p, b + (p - b) / safe)
    colour = np.clip(colour, 0, 255)
    rgba = np.dstack([colour, alpha * 255]).astype(np.float32)
    rgba[alpha <= 0.0] = 0
    return rgba


def paint_over(rgba: np.ndarray, mask: np.ndarray, radius: int = 7) -> np.ndarray:
    """Paints the masked pixels with what is around them (colour only; they stay opaque)."""
    rgb = np.clip(rgba[..., :3], 0, 255).astype(np.uint8)
    filled = cv2.inpaint(rgb, mask.astype(np.uint8), radius, cv2.INPAINT_TELEA)
    out = rgba.copy()
    out[..., :3] = np.where(mask[..., None], filled.astype(np.float32), rgba[..., :3])
    return out


def save(name: str, rgba: np.ndarray, scale: float = 1.0, quality: int = 90) -> None:
    im = Image.fromarray(np.clip(rgba, 0, 255).round().astype(np.uint8), 'RGBA')
    if scale != 1.0:
        # resize premultiplied, so transparent pixels do not bleed their colour into the edges
        a = np.asarray(im).astype(np.float32) / 255
        pre = np.dstack([a[..., :3] * a[..., 3:], a[..., 3:]])
        size = (round(im.width * scale), round(im.height * scale))
        pre = cv2.resize(pre, size, interpolation=cv2.INTER_AREA)
        rgb = pre[..., :3] / np.maximum(pre[..., 3:], 1e-6)
        im = Image.fromarray(
            (np.dstack([np.clip(rgb, 0, 1), pre[..., 3:]]) * 255).round().astype(np.uint8), 'RGBA'
        )
    im.save(OUT / name, 'WEBP', quality=quality, method=6, exact=False)
    if DEBUG:
        bg = Image.new('RGBA', im.size, (90, 160, 90, 255))
        bg.alpha_composite(im)
        bg.convert('RGB').save(DEBUG / f'{Path(name).stem}-on-green.png')
    print(f'{name}: {im.width} × {im.height}, {(OUT / name).stat().st_size / 1024:.1f} KB')


# ----- the frame: the design with everything inside the ink line taken away -----


def frame() -> np.ndarray:
    """The design's frame and parchment with nothing on the parchment."""
    out = paper.copy()

    # The corners of the ink line have little flourishes. The top left one is clean; the others
    # have the close button or the shadows of the spaces on them, so all four get the top left
    # corner of the paper, mirrored, faded into what is around it.
    px0, py0, px1, py1 = PARCHMENT
    tl = img[py0:SLICE, px0:SLICE]
    ch, cw = tl.shape[:2]
    fade = np.ones((ch, cw), np.float32)
    edge = 16
    ramp = (np.arange(edge, dtype=np.float32) + 1) / (edge + 1)
    fade[:, cw - edge :] = np.minimum(fade[:, cw - edge :], ramp[::-1][None, :])
    fade[ch - edge :, :] = np.minimum(fade[ch - edge :, :], ramp[::-1][:, None])
    for flip_x in (False, True):
        for flip_y in (False, True):
            patch, mask = tl, fade
            if flip_x:
                patch, mask = patch[:, ::-1], mask[:, ::-1]
            if flip_y:
                patch, mask = patch[::-1], mask[::-1]
            tx0 = px1 - cw if flip_x else px0
            ty0 = py1 - ch if flip_y else py0
            region = out[ty0 : ty0 + ch, tx0 : tx0 + cw]
            # the paper is a shade lighter or darker in each corner: match it
            shift = np.median(region.reshape(-1, 3), 0) - np.median(patch.reshape(-1, 3), 0)
            shift = np.clip(shift, -6, 6)
            m = mask[..., None]
            out[ty0 : ty0 + ch, tx0 : tx0 + cw] = region * (1 - m) + (patch + shift) * m
    return out


framed = frame()
save_debug('frame-full.png', framed)
save('frame.webp', np.dstack([framed, np.full((H, W), 255, np.float32)]), scale=2 / 3)

# ----- the parts -----

save('chest.webp', cut(CHEST, reach=30))

# the button: a coin with a cross (only the coin — the ink line's flourish is close by)
coin = cut(CLOSE, main_only=True, reach=16)
cx, cy, r = CLOSE_COIN
yy, xx = np.mgrid[CLOSE[1] : CLOSE[3], CLOSE[0] : CLOSE[2]].astype(np.float32)
# its shadow falls downwards: above the middle the coin ends at its rim
sin = np.clip((yy - cy) / np.maximum(np.hypot(xx - cx, yy - cy), 1e-3), 0, 1)
allowed = r + 3 + 11 * sin
coin[..., 3] *= np.clip(allowed - np.hypot(xx - cx, yy - cy), 0, 1)
coin[coin[..., 3] <= 0] = 0
save('close.webp', coin, scale=0.75)

# the two little sparkles after the title
save('sparkles.webp', cut(SPARKLES, reach=6))

# the plaque: both ends as they are, and between them a strip of plain board, which the game
# stretches as wide as it needs (the boards run lengthwise, so stretching keeps them looking right)
plaque = cut(PLAQUE, main_only=True, reach=26)
px = PLAQUE[0]
left = plaque[:, : PLAQUE_LEFT_END - px]
board = plaque[:, PLAQUE_BOARD[0] - px : PLAQUE_BOARD[1] - px].copy()
right = plaque[:, PLAQUE_RIGHT_START - px :]
# the board strip ends in the planks the right end starts with
blend = 24
mix = np.linspace(0, 1, blend, dtype=np.float32)[None, :, None]
board[:, -blend:] = board[:, -blend:] * (1 - mix) + right[:, :blend] * mix
plaque_9 = np.concatenate([left, board, right], axis=1)
save('plaque.webp', plaque_9, scale=0.75)
print(
    '  plaque slices (after scaling): top', round(PLAQUE_SLICE[0] * 0.75),
    'right', round(right.shape[1] * 0.75),
    'bottom', round(PLAQUE_SLICE[1] * 0.75),
    'left', round(left.shape[1] * 0.75),
)


def body(rgba: np.ndarray) -> None:
    """Prints where the opaque tile lies in its picture (the insets in ChestSheet.module.css)."""
    solid = rgba[..., 3] >= 254
    ys, xs = np.nonzero(solid)
    h, w = solid.shape
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    print(
        f'  body {x1 - x0} × {y1 - y0} of {w} × {h}; around it: left {x0}, right {w - x1},'
        f' top {y0}, bottom {h - y1}'
    )


# the spaces
free = cut(TILE_FREE, main_only=True, reach=22)
body(free)
save('space-free.webp', free, scale=0.6)
sparkle_mask = np.zeros(free.shape[:2], bool)
for x0, y0, x1, y1 in TILE_SPARKLES:
    sparkle_mask[y0 - TILE_FREE[1] : y1 - TILE_FREE[1], x0 - TILE_FREE[0] : x1 - TILE_FREE[0]] = True
save('space-filled.webp', paint_over(free, sparkle_mask, 5), scale=0.6)

locked = cut(TILE_LOCKED, main_only=True, reach=22)
body(locked)
lx, ly = TILE_LOCKED[0], TILE_LOCKED[1]
tx0, ty0, tx1, ty1 = TILE_TEXT
region = np.zeros(locked.shape[:2], bool)
region[ty0 - ly : ty1 - ly, tx0 - lx : tx1 - lx] = True
# the letters are light, their outline dark: take the light ones and a few pixels around them
letters = (luma(locked[..., :3]) > 150) & region
letters = cv2.dilate(letters.astype(np.uint8), np.ones((15, 15), np.uint8)).astype(bool) & region
save('space-locked.webp', paint_over(locked, letters, 9), scale=0.6)
