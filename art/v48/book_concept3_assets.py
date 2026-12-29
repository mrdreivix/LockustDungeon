"""Pieces of the player's third design of the alchemist's book (docs/ksiega-alchemika-3.jpg,
2548 x 1536) for the game's book, which otherwise follows the second design (art/v47): the
sheets of parchment its sections are written on and the little things lying on them.

Into src/assets/book/:

* card-sealed.webp: the big sheet of today's tasks, its corners in bronze brackets, a bronze
  seal with crossed keys on cords at the top right and a red one at the bottom right.
* card-torn.webp: a light sheet with torn edges (the one of meetings and events).
* pile-parchment.webp, pile-parchment-top.webp: the pile of aged, burnt-edged sheets of the
  quick note, and its top sheet alone on the same canvas (it flips over when clicked through);
  taller than in the design (a band of its middle mirrored in), as the game's pile is.
* chest-cards.webp (a chest full of flashcards), hourglass.webp, notebook-quill.webp (a
  leather notebook and a quill).

Everything written or drawn on the sheets (titles, tasks, notes, doodles) is taken off: the
paper spread in from the clean paper round it, with the grain of a clean stretch of paper over
it. A sheet's outline is its torn edge, found as the darkest line in a band round a rounded
rectangle (dynamic programming); where something lay over the edge (the hourglass) the stretch
of edge beside it is moved over first; the dagger over the pile's edges is painted over with
what is on either side of it, mirrored in. The things on the sheets are cut
with GrabCut inside outlines drawn round them, their edges soft where they differ from the
paper under them, its colour taken out.

Run from the repository root: python3 art/v48/book_concept3_assets.py (OpenCV, Pillow, numpy).
"""
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

OUT = Path('src/assets/book')
SRC = 'docs/ksiega-alchemika-3.jpg'
IMG = cv2.imread(SRC).astype(np.float32)  # BGR
H, W = IMG.shape[:2]
LUMA = cv2.cvtColor(IMG.astype(np.uint8), cv2.COLOR_BGR2GRAY).astype(np.float32)


def push_pull(img, known):
    pyramid = []
    v = img * known[..., None]
    w = known.astype(np.float32)
    while True:
        pyramid.append((v, w))
        if min(w.shape[:2]) <= 4:
            break
        v, w = cv2.pyrDown(v), cv2.pyrDown(w)
    v, w = pyramid[-1]
    estimate = v / np.maximum(w, 1e-6)[..., None]
    for v, w in reversed(pyramid[:-1]):
        up = cv2.pyrUp(estimate, dstsize=(w.shape[1], w.shape[0]))
        a = np.clip(w * 3, 0, 1)[..., None]
        estimate = a * (v / np.maximum(w, 1e-6)[..., None]) + (1 - a) * up
    return estimate


def grabcut(box, fg=(), bg=(), probable_fg=(), iters=8, scale=1.0):
    """GrabCut inside `box` (x0, y0, x1, y1): polygons (in image coordinates) of sure
    foreground, sure background and probable foreground. Returns the mask of the box."""
    x0, y0, x1, y1 = box
    crop = IMG[y0:y1, x0:x1].astype(np.uint8)
    mask = np.full(crop.shape[:2], cv2.GC_PR_BGD, np.uint8)
    for poly in probable_fg:
        cv2.fillPoly(mask, [np.int32(np.array(poly) - [x0, y0])], cv2.GC_PR_FGD)
    for poly in fg:
        cv2.fillPoly(mask, [np.int32(np.array(poly) - [x0, y0])], cv2.GC_FGD)
    for poly in bg:
        cv2.fillPoly(mask, [np.int32(np.array(poly) - [x0, y0])], cv2.GC_BGD)
    # the box's own border is background
    mask[:2, :] = cv2.GC_BGD; mask[-2:, :] = cv2.GC_BGD; mask[:, :2] = cv2.GC_BGD; mask[:, -2:] = cv2.GC_BGD
    bgm = np.zeros((1, 65), np.float64); fgm = np.zeros((1, 65), np.float64)
    cv2.grabCut(crop, mask, None, bgm, fgm, iters, cv2.GC_INIT_WITH_MASK)
    return ((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD)).astype(np.uint8)


def largest(mask):
    count, labels, stats, _ = cv2.connectedComponentsWithStats(mask, 8)
    if count <= 1:
        return mask
    return (labels == 1 + np.argmax(stats[1:, 4])).astype(np.uint8)


def fill_holes(mask):
    contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    out = np.zeros_like(mask)
    cv2.drawContours(out, contours, -1, 1, -1)
    return out


def paper_estimate(box, objmask, grow=9, dark=30):
    """The paper under an object: spread in from the box's pixels outside the object (and
    not much darker than the paper round them, so that doodles do not count)."""
    x0, y0, x1, y1 = box
    crop = IMG[y0:y1, x0:x1]
    lum = LUMA[y0:y1, x0:x1]
    local = cv2.GaussianBlur(lum, (0, 0), 15)
    known = ((cv2.dilate(objmask, np.ones((grow, grow), np.uint8)) == 0) & (lum > local - dark)).astype(np.float32)
    return push_pull(crop, known)


def soft_alpha(box, solid, t0=14, t1=48, band=7):
    """A soft alpha: 1 inside `solid`, and in a band round it as much as the pixel differs
    from the paper under it; colours with the paper taken out."""
    x0, y0, x1, y1 = box
    crop = IMG[y0:y1, x0:x1]
    P = paper_estimate(box, solid)
    d = np.sqrt(((crop - P) ** 2).sum(-1))
    near = cv2.dilate(solid, np.ones((band, band), np.uint8))
    inner = cv2.erode(solid, np.ones((3, 3), np.uint8)).astype(np.float32)
    soft = np.clip((d - t0) / (t1 - t0), 0, 1) * near
    alpha = np.maximum(inner, soft)
    alpha = cv2.GaussianBlur(alpha, (0, 0), 0.7)
    a = np.maximum(alpha, 1e-3)[..., None]
    color = np.clip(np.where(alpha[..., None] > 0.03, (crop - (1 - alpha[..., None]) * P) / a, crop), 0, 255)
    return color, alpha, P


def trim(bgr, alpha, pad=3):
    ys, xs = np.nonzero(alpha > 0.02)
    t, b = max(0, ys.min() - pad), min(alpha.shape[0], ys.max() + 1 + pad)
    l, r = max(0, xs.min() - pad), min(alpha.shape[1], xs.max() + 1 + pad)
    return bgr[t:b, l:r], alpha[t:b, l:r], (l, t)


def rgba(bgr, alpha):
    return np.dstack([np.clip(bgr, 0, 255)[..., ::-1], np.clip(alpha * 255, 0, 255)]).astype(np.uint8)


def poly_cut(box, polys, sure=(), iters=8, t0=14, t1=48, band=5):
    """GrabCut inside generous outlines `polys` (everything outside them is background), then a
    soft edge; `sure` are polygons of certain foreground."""
    x0, y0, x1, y1 = box
    crop = IMG[y0:y1, x0:x1].astype(np.uint8)
    mask = np.full(crop.shape[:2], cv2.GC_BGD, np.uint8)
    for poly in polys:
        cv2.fillPoly(mask, [np.int32(np.array(poly) - [x0, y0])], cv2.GC_PR_FGD)
    for poly in sure:
        cv2.fillPoly(mask, [np.int32(np.array(poly) - [x0, y0])], cv2.GC_FGD)
    bgm = np.zeros((1, 65), np.float64); fgm = np.zeros((1, 65), np.float64)
    cv2.grabCut(crop, mask, None, bgm, fgm, iters, cv2.GC_INIT_WITH_MASK)
    m = ((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD)).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    count, labels, stats, _ = cv2.connectedComponentsWithStats(m, 8)
    keep = np.zeros_like(m)
    for i in range(1, count):
        if stats[i, 4] > 150:
            keep[labels == i] = 1
    m = fill_holes(keep)
    allowed = np.zeros_like(m)
    for poly in polys:
        cv2.fillPoly(allowed, [np.int32(np.array(poly) - [x0, y0])], 1)
    color, alpha, P = soft_alpha(box, m, t0=t0, t1=t1, band=band)
    alpha = alpha * cv2.GaussianBlur(allowed.astype(np.float32), (0, 0), 1.0)
    return color, alpha, m


def rounded_rect_path(x0, y0, x1, y1, r, step=1.0):
    """Points along a rounded rectangle (clockwise from the top-left), with outward normals."""
    pts, normals = [], []
    def add_line(ax, ay, bx, by, nx, ny):
        n = int(max(abs(bx - ax), abs(by - ay)) / step)
        for i in range(n):
            t = i / max(n, 1)
            pts.append((ax + (bx - ax) * t, ay + (by - ay) * t)); normals.append((nx, ny))
    def add_arc(cx, cy, a0, a1):
        n = int(abs(a1 - a0) * r / step) + 1
        for i in range(n):
            a = a0 + (a1 - a0) * i / n
            pts.append((cx + r * np.cos(a), cy + r * np.sin(a))); normals.append((np.cos(a), np.sin(a)))
    add_line(x0 + r, y0, x1 - r, y0, 0, -1)
    add_arc(x1 - r, y0 + r, -np.pi / 2, 0)
    add_line(x1, y0 + r, x1, y1 - r, 1, 0)
    add_arc(x1 - r, y1 - r, 0, np.pi / 2)
    add_line(x1 - r, y1, x0 + r, y1, 0, 1)
    add_arc(x0 + r, y1 - r, np.pi / 2, np.pi)
    add_line(x0, y1 - r, x0, y0 + r, -1, 0)
    add_arc(x0 + r, y0 + r, np.pi, 1.5 * np.pi)
    return np.array(pts, np.float32), np.array(normals, np.float32)


def trace_edge(img_luma, rect, r=30, band=20, smooth=1, cost=None, bias=0.0):
    """The closed outline of a card round `rect` (its rough edge), following the darkest line in
    a band of +-`band` px across the rough edge (dynamic programming, at most `smooth` px of
    change in offset per step). Returns the polygon of the outline."""
    x0, y0, x1, y1 = rect
    pts, nrm = rounded_rect_path(x0, y0, x1, y1, r)
    offs = np.arange(-band, band + 1, dtype=np.float32)
    mx = pts[:, None, 0] + nrm[:, None, 0] * offs[None, :]
    my = pts[:, None, 1] + nrm[:, None, 1] * offs[None, :]
    src = img_luma if cost is None else cost
    C = cv2.remap(src.astype(np.float32), mx, my, cv2.INTER_LINEAR)
    C = C + bias * np.abs(offs)[None, :]
    n, k = C.shape
    best = None
    # close the loop: try a few starting offsets, keep the cheapest path ending where it began
    for start in range(0, k, max(1, k // 8)):
        D = np.full((n, k), np.inf, np.float32); B = np.zeros((n, k), np.int32)
        D[0, :] = np.inf; D[0, start] = C[0, start]
        for i in range(1, n):
            prev = D[i - 1]
            cand = np.stack([np.roll(prev, s) if s != 0 else prev for s in range(-smooth, smooth + 1)])
            for j, s in enumerate(range(-smooth, smooth + 1)):
                if s > 0: cand[j, :s] = np.inf
                if s < 0: cand[j, s:] = np.inf
            arg = np.argmin(cand, 0)
            D[i] = cand[arg, np.arange(k)] + C[i]
            B[i] = np.arange(k) - (arg - smooth)
        end = D[-1, max(0, start - smooth):start + smooth + 1]
        jend = max(0, start - smooth) + int(np.argmin(end))
        total = D[-1, jend]
        if best is None or total < best[0]:
            path = [jend]
            for i in range(n - 1, 0, -1):
                path.append(B[i, path[-1]])
            best = (total, path[::-1])
    path = np.array(best[1])
    outline = pts + nrm * offs[path][:, None]
    return outline


def outline_mask(outline, shape, grow=0.0, feather=0.8):
    """A soft mask inside an outline (supersampled), grown outwards by `grow` px."""
    s = 4
    m = np.zeros((shape[0] * s, shape[1] * s), np.uint8)
    cv2.fillPoly(m, [np.int32(outline * s)], 255)
    if grow > 0:
        g = int(round(grow * s)) * 2 + 1
        m = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (g, g)))
    m = cv2.resize(m, (shape[1], shape[0]), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    return cv2.GaussianBlur(m, (0, 0), feather) if feather else m


def tiled(texture, h, w):
    t = np.concatenate([texture, texture[:, ::-1]], axis=1)
    t = np.concatenate([t, t[::-1]], axis=0)
    return np.tile(t, (h // t.shape[0] + 1, w // t.shape[1] + 1, 1))[:h, :w]


def clean_card(work, outline, box, rim=10, erase_polys=(), keep_polys=(), thr=16, grow=7,
               grain_patch=None, grain=1.0, feather=1.2):
    """The card inside `outline` with whatever is written or drawn on it taken off: the paper
    spread in from the clean paper round it, with the card's own grain over it. The torn rim
    (`rim` px inside the outline) and `keep_polys` stay as they are. Works on `box` of `work`."""
    x0, y0, x1, y1 = box
    crop = work[y0:y1, x0:x1].copy()
    h, w = crop.shape[:2]
    inside = np.zeros((h, w), np.uint8)
    cv2.fillPoly(inside, [np.int32(outline - [x0, y0])], 1)
    core = cv2.erode(inside, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * rim + 1, 2 * rim + 1)))
    lum = cv2.cvtColor(np.clip(crop, 0, 255).astype(np.uint8), cv2.COLOR_BGR2GRAY).astype(np.float32)
    med = cv2.medianBlur(np.clip(lum, 0, 255).astype(np.uint8), 41).astype(np.float32)
    ink = (np.abs(lum - med) > thr).astype(np.uint8)
    ink = cv2.dilate(ink, np.ones((grow, grow), np.uint8))
    region = ink.copy()
    for poly in erase_polys:
        cv2.fillPoly(region, [np.int32(np.array(poly) - [x0, y0])], 1)
    keep = np.zeros((h, w), np.uint8)
    for poly in keep_polys:
        cv2.fillPoly(keep, [np.int32(np.array(poly) - [x0, y0])], 1)
    region = region * core * (1 - keep)
    halo = cv2.dilate(region, np.ones((7, 7), np.uint8))
    keep_wide = cv2.dilate(keep, np.ones((13, 13), np.uint8))
    known = ((halo == 0) & (inside == 1) & (keep_wide == 0) & (ink == 0)).astype(np.float32)
    smooth = push_pull(crop, known)
    if grain_patch is not None:
        gx0, gy0, gx1, gy1 = grain_patch
        p = work[gy0:gy1, gx0:gx1]
        g = p - cv2.GaussianBlur(p, (0, 0), 5)
        smooth = smooth + tiled(g, h, w) * grain
    soft = cv2.GaussianBlur(region.astype(np.float32), (0, 0), feather)
    if feather > 1.2:  # (the softness grows inwards only: the rim stays as it is)
        soft = np.minimum(soft * 2, 1) * cv2.GaussianBlur(region.astype(np.float32), (0, 0), 1.2)
    soft = soft[..., None]
    out = crop * (1 - soft) + smooth * soft
    return out, inside, region


def save(name, bgr, alpha, lossless=False):
    bgr, alpha, off = trim(bgr, alpha)
    Image.fromarray(rgba(bgr, alpha), 'RGBA').save(OUT / name, lossless=lossless, quality=90, alpha_quality=100, method=6)
    print(f'{name}: {bgr.shape[1]} x {bgr.shape[0]}')
    return off


def moved_over(work, y0, y1, x0, x1, dx, fade=(8, 6), fade_bottom=0):
    """`work[y0:y1, x0:x1]` replaced by the stretch `dx` px beside it, its seams feathered."""
    src = work[y0:y1, x0 + dx:x1 + dx].copy()
    w = x1 - x0
    ramp = np.ones(w, np.float32)
    ramp[:fade[0]] = np.linspace(0, 1, fade[0])
    ramp[-fade[1]:] = np.linspace(1, 0, fade[1])
    m = np.repeat(ramp[None, :], y1 - y0, 0)
    if fade_bottom:
        m[-fade_bottom:] *= np.linspace(1, 0, fade_bottom)[:, None]
    m = m[..., None]
    work[y0:y1, x0:x1] = src * m + work[y0:y1, x0:x1] * (1 - m)


def luma_of(work):
    return cv2.GaussianBlur(cv2.cvtColor(np.clip(work, 0, 255).astype(np.uint8), cv2.COLOR_BGR2GRAY).astype(np.float32), (0, 0), 1.0)


CLEAN = (640, 480, 900, 760)  # a clean stretch of the tasks sheet, for grain


def chest():
    box = (1960, 255, 2310, 545)
    fg = [[(2075, 410), (2245, 410), (2245, 495), (2075, 495)],
          [(2080, 300), (2250, 300), (2250, 330), (2080, 330)],
          [(2000, 470), (2060, 478), (2058, 500), (2000, 495)]]
    bg = [[(1990, 262), (2075, 262), (2075, 350), (1990, 350)],
          [(2215, 262), (2310, 262), (2310, 305), (2262, 305), (2240, 303), (2215, 298)],
          [(2185, 515), (2300, 515), (2300, 545), (2185, 545)]]
    m = fill_holes(largest(grabcut(box, fg=fg, bg=bg, iters=10)))
    color, alpha, _ = soft_alpha(box, m)
    save('chest-cards.webp', color, alpha)


def hourglass():
    box = (495, 1005, 630, 1170)
    outline = [(546, 1023), (613, 1039), (615, 1052), (589, 1141), (585, 1154), (511, 1133), (513, 1118), (537, 1048), (539, 1029)]
    color, alpha, _ = poly_cut(box, [outline], [[(548, 1060), (575, 1060), (566, 1125), (543, 1120)]])
    save('hourglass.webp', color, alpha)


def notebook():
    box = (1560, 595, 1765, 765)
    book = [(1605, 602), (1701, 614), (1703, 650), (1707, 690), (1701, 702), (1697, 742), (1662, 753), (1592, 743), (1587, 757),
            (1570, 752), (1566, 700), (1579, 660), (1595, 614)]
    quill = [(1744, 633), (1749, 637), (1747, 656), (1736, 681), (1723, 701), (1706, 721), (1698, 736), (1689, 748), (1680, 748),
             (1683, 735), (1691, 715), (1694, 700), (1704, 675), (1714, 652), (1729, 639)]
    sure = [[(1610, 640), (1680, 630), (1685, 700), (1605, 715)], [(1735, 649), (1741, 652), (1713, 701), (1705, 699)]]
    color, alpha, _ = poly_cut(box, [book, quill], sure)
    save('notebook-quill.webp', color, alpha)


def torn_card():
    """The sheet of meetings: its top edge under the hourglass is the stretch to its left."""
    work = IMG.copy()
    moved_over(work, 1016, 1082, 530, 616, -86)
    outline = trace_edge(luma_of(work), (196, 1044, 623, 1273), r=22, band=12, smooth=1)
    box = (180, 1025, 640, 1290)
    erase = [[(225, 1065), (320, 1065), (320, 1130), (225, 1130)],
             [(285, 1060), (520, 1060), (520, 1135), (285, 1135)],
             [(505, 1050), (620, 1050), (620, 1160), (505, 1160)],
             [(220, 1150), (600, 1150), (600, 1265), (220, 1265)]]
    out, inside, _ = clean_card(work, outline, box, rim=9, erase_polys=erase, grain_patch=CLEAN, grain=0.6)
    alpha = outline_mask(outline - box[:2], inside.shape, grow=1.0, feather=0.7)
    save('card-torn.webp', out, alpha)


def sealed_card():
    """The sheet of tasks, with its brackets and seals (the dagger of the pile below pokes into
    its bottom edge: the edge to the left of it, moved over)."""
    work = IMG.copy()
    moved_over(work, 975, 1022, 950, 1012, -64, fade=(6, 6))
    brackets = [
        [(185, 234), (253, 234), (250, 245), (215, 252), (207, 262), (202, 300), (193, 304), (185, 300)],
        [(1145, 234), (1207, 234), (1207, 302), (1197, 304), (1191, 262), (1181, 252), (1148, 246)],
        [(185, 946), (195, 946), (208, 968), (212, 985), (240, 990), (256, 1012), (252, 1016), (190, 1016), (185, 1010)],
        [(1207, 945), (1208, 1014), (1140, 1014), (1148, 1000), (1175, 992), (1185, 975), (1195, 947)]]
    seal1 = [(978, 233), (1030, 231), (1060, 262), (1100, 258), (1150, 262), (1182, 300), (1186, 352), (1210, 372), (1210, 425),
             (1196, 425), (1160, 410), (1120, 420), (1060, 418), (1035, 395), (1025, 350), (1030, 300), (1040, 285), (975, 245)]
    seal2 = [(1196, 830), (1210, 838), (1210, 878), (1176, 905), (1178, 950), (1160, 975), (1140, 975), (1135, 990), (1112, 1003),
             (1090, 1012), (1075, 1018), (1060, 1018), (1022, 1015), (1020, 1003), (1060, 985), (1080, 960), (1080, 905), (1110, 880),
             (1160, 870)]
    keep = brackets + [seal1, seal2]
    cost = luma_of(work)
    neutral = np.zeros(cost.shape, np.uint8)
    for poly in keep:
        cv2.fillPoly(neutral, [np.int32(poly)], 1)
    cost[neutral == 1] = 215
    outline = trace_edge(None, (188, 236, 1204, 1002), r=10, band=11, smooth=1, cost=cost)
    box = (170, 220, 1225, 1030)
    x0, y0 = box[:2]
    erase = [[(205, 250), (590, 250), (590, 995), (205, 995)],
             [(850, 250), (1030, 250), (1030, 348), (850, 348)],
             [(1125, 405), (1170, 405), (1170, 462), (1125, 462)],
             [(1118, 780), (1172, 780), (1172, 862), (1118, 862)],
             [(860, 885), (1078, 885), (1078, 990), (860, 990)]]
    out, inside, _ = clean_card(work, outline, box, rim=8, erase_polys=erase, keep_polys=keep, grain_patch=CLEAN, grain=0.9)
    alpha = outline_mask(outline - [x0, y0], inside.shape, grow=1.0, feather=0.7)
    # the brackets and the cords where they reach past the edge: as much as they differ from the page
    h, w = inside.shape
    extra = np.zeros((h, w), np.uint8)
    for poly in keep:
        cv2.fillPoly(extra, [np.int32(np.array(poly) - [x0, y0])], 1)
    page = work[y0:y0 + h, x0:x0 + w]
    P = push_pull(page, ((alpha < 0.05) & (extra == 0)).astype(np.float32))
    d = np.sqrt(((page - P) ** 2).sum(-1))
    outside = np.clip((d - 12) / 30, 0, 1) * cv2.GaussianBlur(extra.astype(np.float32), (0, 0), 1.0)
    every = np.maximum(alpha, outside)
    a = np.maximum(every, 1e-3)[..., None]
    past = (alpha < 0.5)[..., None] & (outside > 0.03)[..., None]
    color = np.where(past, np.clip((page - (1 - every[..., None]) * P) / a, 0, 255), out)
    save('card-sealed.webp', color, every)


def vertical_seam(error):
    """The path from the top row to the bottom one through `error` (rows x columns) where the sum
    is least, moving at most one column a row; returns its column in each row and its cost."""
    h, w = error.shape
    total = error.astype(np.float64).copy()
    back = np.zeros((h, w), np.int32)
    for i in range(1, h):
        prev = total[i - 1]
        options = np.stack([np.r_[np.inf, prev[:-1]], prev, np.r_[prev[1:], np.inf]])
        best = np.argmin(options, 0)
        total[i] += options[best, np.arange(w)]
        back[i] = np.arange(w) + best - 1
    path = np.zeros(h, np.int32)
    path[-1] = int(np.argmin(total[-1]))
    for i in range(h - 1, 0, -1):
        path[i - 1] = back[i, path[i]]
    return path, float(total[-1].min())


def patch_mirrored(work, y0, y1, x0, x1, band=8, fade_bottom=8):
    """`work[y0:y1, x0:x1]` painted over with what is on either side of it, mirrored in: its left
    part from the left, its right part from the right, each lifted or lowered towards the middle
    (in proportion) so that they meet there at the same heights, joined along the seam from top to
    bottom where they differ least. So the torn edges run on through it as they run on either side:
    at its sides they meet their own mirror images, in the middle each other."""
    stack = work.astype(np.float32)
    h = y1 - y0
    rows = np.arange(h)[:, None] + y0

    def half(columns, sources, lifts):
        map_x = np.repeat(sources[None, :].astype(np.float32), h, 0)
        map_y = (rows + lifts[None, :]).astype(np.float32)
        return cv2.remap(stack, map_x, map_y, cv2.INTER_LINEAR)

    best = None
    for middle in range(x0 + 30, x1 - 29, 4):
        cols = np.arange(middle - band, middle + band)
        lefts = {}
        for lift in range(-10, 11):
            share = (cols - x0) / (middle - x0)
            lefts[lift] = half(cols, x0 - 1 - (cols - x0), lift * share)
        rights = {}
        for lift in range(-10, 11):
            share = (x1 - cols) / (x1 - middle)
            rights[lift] = half(cols, x1 + (x1 - 1 - cols), lift * share)
        for lift_left, left in lefts.items():
            for lift_right, right in rights.items():
                seam, cost = vertical_seam(((left - right) ** 2).sum(-1))
                if best is None or cost < best[0]:
                    best = (cost, middle, lift_left, lift_right, seam)
    _, middle, lift_left, lift_right, seam = best
    cols = np.arange(x0, x1)
    left = half(cols, x0 - 1 - (cols - x0), lift_left * np.clip((cols - x0) / (middle - x0), 0, None))
    right = half(cols, x1 + (x1 - 1 - cols), lift_right * np.clip((x1 - cols) / (x1 - middle), 0, None))
    take_right = (cols[None, :] >= (middle - band + seam)[:, None]).astype(np.float32)
    take_right = cv2.GaussianBlur(take_right, (0, 0), 0.8)[..., None]
    patch = left * (1 - take_right) + right * take_right
    keep = np.zeros((h, 1, 1), np.float32)
    if fade_bottom:
        keep[-fade_bottom:, 0, 0] = np.linspace(0, 1, fade_bottom)
    work[y0:y1, x0:x1] = patch * (1 - keep) + work[y0:y1, x0:x1] * keep
    return middle, lift_left, lift_right


def taller(layers, band, copies=1):
    """The pile made taller without stretching it: the band of rows `band` (start, end) of each
    layer laid in again after itself, upside down and then the right way up (`copies` times), so
    every join is a mirror and the torn sides meet edge to edge."""
    start, end = band
    out = []
    for layer in layers:
        piece = layer[start:end]
        parts = [layer[:end]]
        for _ in range(copies):
            parts += [piece[::-1], piece]
        parts.append(layer[end:])
        out.append(np.concatenate(parts, 0))
    return out


def pile():
    """The pile of the quick note, and its top sheet on the same canvas. The dagger over the sheets'
    top edges is replaced by the stretch of edges beside it; the top sheet's inside is painted over
    with its own paper smoothed (its torn rim and curled corners stay), joined softly; and the
    pile is made taller (a band of its middle mirrored in twice), as the game's pile is about as
    tall as it is wide: stretched to that, its torn sides were smeared."""
    global IMG
    original = IMG
    work = IMG.copy()
    # (the dagger's blade reaches into the sheet down to y 1112)
    dx = patch_mirrored(work, 1022, 1120, 893, 1006)
    IMG = work
    front = np.array([
        (702, 1077), (720, 1073), (740, 1072), (760, 1072), (780, 1074), (800, 1077), (818, 1079), (835, 1083), (850, 1079), (870, 1076),
        (890, 1074), (910, 1071), (930, 1069), (950, 1066), (975, 1064), (1000, 1062), (1025, 1062), (1050, 1063), (1075, 1065), (1100, 1061),
        (1125, 1057), (1145, 1058), (1153, 1057), (1161, 1062), (1164, 1085), (1161, 1110), (1160, 1135), (1158, 1155), (1162, 1180), (1165, 1205),
        (1168, 1230), (1170, 1255), (1166, 1275), (1140, 1279), (1110, 1280), (1080, 1281), (1050, 1280), (1020, 1278), (990, 1278), (960, 1278),
        (930, 1279), (900, 1280), (870, 1278), (855, 1275), (840, 1272), (820, 1267), (805, 1263), (790, 1262), (770, 1260), (750, 1259),
        (730, 1258), (710, 1258), (690, 1254), (680, 1246), (677, 1230), (675, 1210), (674, 1190), (673, 1170), (673, 1150), (674, 1130),
        (676, 1110), (677, 1100), (685, 1090), (694, 1082)], np.float32)
    # each point snapped to the darkest pixel across the edge (the burnt rim), within 4 px
    luma = luma_of(work)
    n = len(front)
    snapped = front.copy()
    for i in range(n):
        t = front[(i + 1) % n] - front[i - 1]
        nrm = np.array([t[1], -t[0]]) / (np.hypot(*t) + 1e-6)
        options = [front[i] + nrm * o for o in np.arange(-4, 4.5, 0.5)]
        snapped[i] = min(options, key=lambda p: luma[int(round(p[1])), int(round(p[0]))])
    dense = []
    for i in range(n):
        a, b = snapped[i], snapped[(i + 1) % n]
        k = int(np.hypot(*(b - a))) + 1
        dense += [a + (b - a) * j / k for j in range(k)]
    dense = np.array(dense, np.float32)
    box = (640, 1025, 1215, 1305)
    bx, by = box[:2]
    bg = [[(1180, 1255), (1215, 1255), (1215, 1305), (1180, 1305)], [(640, 1025), (1215, 1025), (1215, 1036), (640, 1036)]]
    sheets = fill_holes(largest(grabcut(box, fg=[front.tolist()], bg=bg, iters=10)))
    pile_alpha = cv2.GaussianBlur(sheets.astype(np.float32), (0, 0), 0.8)
    keep = [
        [(672, 1068), (722, 1066), (724, 1082), (713, 1110), (674, 1114)],  # the curled top left corner
        [(1110, 1226), (1178, 1222), (1178, 1292), (1102, 1292)],  # the curled bottom right corner
    ]
    out, inside = smoothed_sheet(work, dense, box, keep, PILE_WRITING)
    h, w = inside.shape
    top_alpha = outline_mask(dense - [bx, by], (h, w), grow=1.0, feather=0.7)
    color = out * top_alpha[..., None] + work[by:by + h, bx:bx + w] * (1 - top_alpha[..., None])
    IMG = original
    # both on the pile's canvas (the top sheet lies exactly on the pile)
    ys, xs = np.nonzero(pile_alpha > 0.02)
    t, b, l, r = max(0, ys.min() - 3), ys.max() + 4, max(0, xs.min() - 3), xs.max() + 4
    color, pile_alpha, top_alpha = color[t:b, l:r], pile_alpha[t:b, l:r], top_alpha[t:b, l:r]
    color, pile_alpha, top_alpha = taller([color, pile_alpha, top_alpha], PILE_BAND)
    for name, alpha in (('pile-parchment.webp', pile_alpha), ('pile-parchment-top.webp', top_alpha)):
        Image.fromarray(rgba(color, alpha), 'RGBA').save(OUT / name, quality=90, alpha_quality=100, method=6)
        print(f'{name}: {color.shape[1]} x {color.shape[0]} (the dagger painted over: middle, lifts {dx})')


# the rows of the pile (on its canvas) mirrored in to make it taller: from below the curled top
# left corner to above the curled corner at the bottom right
PILE_BAND = (84, 184)

# what is written and drawn on the top sheet of the pile: the heading, the note, the drawings,
# the signature, the dagger's blade
PILE_WRITING = [(700, 1095, 1025, 1152), (690, 1168, 870, 1235), (1035, 1080, 1070, 1110), (1068, 1076, 1158, 1158),
                (1068, 1162, 1152, 1232), (992, 1226, 1072, 1268), (895, 1080, 965, 1114)]


def smoothed_sheet(work, outline, box, keep, writing, rim=12):
    """The inside of a sheet painted over with its own paper, smoothed: the tones of the paper
    that is not written or drawn on (lighter in the middle, darker to the edges), blurred, with
    the fine grain of clean paper over them; joined softly to the torn rim and to what is kept."""
    x0, y0, x1, y1 = box
    crop = work[y0:y1, x0:x1]
    h, w = crop.shape[:2]
    inside = np.zeros((h, w), np.uint8)
    cv2.fillPoly(inside, [np.int32(outline - [x0, y0])], 1)
    kept = np.zeros((h, w), np.uint8)
    for poly in keep:
        cv2.fillPoly(kept, [np.int32(np.array(poly) - [x0, y0])], 1)
    lum = cv2.cvtColor(np.clip(crop, 0, 255).astype(np.uint8), cv2.COLOR_BGR2GRAY).astype(np.float32)
    med = cv2.medianBlur(np.clip(lum, 0, 255).astype(np.uint8), 41).astype(np.float32)
    ink = (np.abs(lum - med) > 14).astype(np.uint8)
    for wx0, wy0, wx1, wy1 in writing:
        ink[wy0 - y0:wy1 - y0, wx0 - x0:wx1 - x0] = 1
    ink = cv2.dilate(ink, np.ones((7, 7), np.uint8))
    paper = cv2.erode(inside, np.ones((9, 9), np.uint8)) & (1 - ink) & (1 - cv2.dilate(kept, np.ones((9, 9), np.uint8)))
    tones = cv2.GaussianBlur(push_pull(crop, paper.astype(np.float32)), (0, 0), 10)
    gx0, gy0, gx1, gy1 = CLEAN
    patch = work[gy0:gy1, gx0:gx1]
    tones = tones + tiled(patch - cv2.GaussianBlur(patch, (0, 0), 5), h, w) * 0.7
    region = cv2.erode(inside, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * rim + 1, 2 * rim + 1))) & (1 - kept)
    soft = cv2.GaussianBlur(region.astype(np.float32), (0, 0), 5) * cv2.erode(inside, np.ones((5, 5), np.uint8))
    soft = soft[..., None]
    return crop * (1 - soft) + tones * soft, inside


def main():
    chest()
    hourglass()
    notebook()
    torn_card()
    sealed_card()
    pile()


if __name__ == '__main__':
    main()
