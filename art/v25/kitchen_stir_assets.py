"""
Cuts Pufek stirring the potion out of the player's two pictures of him at the cauldron (from
Gemini, 1580 × 2576 px each — a repainted close-up of the kitchen, so they sit on it exactly):

    docs/kuchnia-mieszanie-1.jpg   the spoon leaning left, Pufek frowning at the potion ("A")
    docs/kuchnia-mieszanie-2.jpg   the same scene, the spoon leaning right, Pufek smiling ("B")

    python3 art/v25/kitchen_stir_assets.py docs/kuchnia-mieszanie-1.jpg docs/kuchnia-mieszanie-2.jpg OUT_DIR [DEBUG_DIR]

Needs Python 3 with numpy, opencv-python and Pillow. Reads the cauldron of the kitchen
(src/assets/rooms/kitchen-cauldron.webp: Pufek is cut off where it covers him) and writes into
OUT_DIR the pieces for src/assets/rooms/ (WebP, 2.5 px per scene unit):

    kitchen-pufek-body.webp         his cape (left half from B, right half from A, a patch on
                                    each), the scarf and his chest between the cape's halves
    kitchen-pufek-scarf.webp        the scarf again, drawn over the tops of his arms
    kitchen-pufek-head.webp         face (A) and beret, painted on a little under the scarf, the
                                    leaves and the key, so they can move without leaving holes
    kitchen-pufek-ear-left/right    the floppy ears (the left one from B: A's spoon lies on it)
    kitchen-pufek-leaves.webp, kitchen-pufek-key.webp
    kitchen-pufek-smile.webp        B's face where it differs from A's: brows, eyes, smile
    kitchen-pufek-eyes-closed.webp  the skin under the eyes of both faces with a closed lid on it
    kitchen-pufek-spoon.webp        A's wooden spoon alone: the painted top and bowl, the stretch
                                    the paws hid painted anew from the handle's own cross-section
                                    (two of them: above the paws and below, lit by the potion), the
                                    bowl fading out where it dips into the potion
    kitchen-pufek-paw-up/down.webp  A's two paws gripping it, fading out at the wrist

and prints the rectangles of the pieces in scene units, for src/render/scenes/kitchenPufek.ts.

How the cutting works: the pictures are flat areas of colour between thick dark outlines. Every
area (everything lighter than "ink", L >= 120, with the outlines closed a little) is a region;
the regions are picked by hand-placed seed points — each piece is a list of points inside its
areas — and each outline goes to the piece in front of the two it separates (the spoon in front
of everything, the scarf in front of the face, the ears in front of the scarf…). Where the
outline is too faint to stop a region (the steam over the right side of the cape), a line drawn
by hand closes it. Dark painted parts (the shaded underside of the beret, the leaves' lower lobes,
the key's ring) are "ink" too, so they come back by closing the silhouette and by the convex hull
of the leaves and the key. The arms of both pictures are dropped: the game draws them itself,
reaching from under the scarf to the paws, as the spoon goes round. Pass DEBUG_DIR for the pieces
of each picture in false colour.
"""
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

REPO = Path(__file__).resolve().parents[2]
SRC_A = Path(sys.argv[1])
SRC_B = Path(sys.argv[2])
OUT = Path(sys.argv[3])
DEBUG = Path(sys.argv[4]) if len(sys.argv) > 4 else None
OUT.mkdir(parents=True, exist_ok=True)
if DEBUG:
    DEBUG.mkdir(parents=True, exist_ok=True)

A = cv2.imread(str(SRC_A))
B = cv2.imread(str(SRC_B))
H, W = A.shape[:2]
assert (W, H) == (1580, 2576) and B.shape == A.shape, 'measured on the 1580 × 2576 pictures'

# picture px -> scene units: the pictures are the kitchen from x 513, y 806 (painting px), a third
# of their size (measured on the bricks, the hearth and the cauldron, which match to a pixel)
TO_UNITS = (0.168802, 256.6186, 402.9755)
PX_PER_UNIT = 2.5
CAULDRON = REPO / 'src/assets/rooms/kitchen-cauldron.webp'

# ---- the region map ---------------------------------------------------------------------------
INK_L = 120          # darker than this (CIE L, 0..255) is outline ("ink")
INK_CLOSE = 9        # outlines closed by this much, so a region does not leak through a thin gap
# where the frames are faint: extra outline drawn by hand (A: the cape's right edge in the steam)
BAR_A = [[(1035, 855), (1070, 890), (1100, 930), (1130, 980), (1160, 1030), (1190, 1070), (1215, 1105),
          (1245, 1165)]]
# loosely round all of Pufek: a region reaching out of it is background
LOOSE = [(780, 10), (940, 10), (1110, 60), (1230, 140), (1270, 260), (1300, 330), (1300, 650), (1340, 720),
         (1345, 880), (1265, 960), (1280, 1100), (1300, 1400), (200, 1400), (240, 1100), (225, 960), (215, 800),
         (220, 560), (300, 470), (360, 330), (430, 150), (600, 90), (760, 60)]
# background inside that loose line: bricks between the leaves, the fire glow by his shoulders…
BG_SEEDS_A = [(290, 1000), (1075, 150), (1000, 60), (320, 575), (395, 820), (270, 686), (267, 785),
              (1250, 543)]

# ---- the pieces of A: points inside each one's areas -----------------------------------------
PIECES_A = {
    'spoon': [(461, 673), (495, 762)],
    'face': [(684, 582), (582, 517), (794, 522), (557, 608), (792, 620), (660, 678), (451, 773)],
    'hat': [(862, 260), (556, 370), (889, 431), (1010, 351), (932, 350), (1226, 370), (979, 437), (1148, 435)],
    'leaves': [(826, 63), (1037, 121), (1016, 172)],
    'key': [(1231, 570), (1241, 474), (1183, 482), (1220, 507), (1216, 415)],
    'earL': [(431, 576), (374, 722)],
    'earR': [(1187, 781)],
    'scarf': [(731, 849), (967, 770), (1011, 749), (979, 826), (1022, 839), (1059, 838), (1053, 759),
              (1032, 723), (583, 849), (631, 880), (601, 900), (582, 801), (563, 818), (546, 787)],
    'cloakR': [(979, 1226), (662, 1077), (957, 1046)],
    'cloakL': [(325, 1089), (374, 887), (416, 843)],
    'armL': [(433, 962), (440, 806), (501, 1045)],
    'armR': [(771, 997), (522, 995)],
}
# the outline between two pieces goes to the one in front: this order, but for these pairs
ORDER = ['spoon', 'key', 'leaves', 'scarf', 'hat', 'face', 'earL', 'earR', 'armL', 'armR', 'cloakL', 'cloakR']
IN_FRONT = [('earL', 'scarf'), ('earR', 'scarf'), ('armL', 'scarf'), ('armR', 'scarf')]
# the paws: the ends of the arms beyond these cuts across the wrists
PAW_UP_CUT = ((420, 873), (520, 944))     # upper paw: above and right of this line
PAW_DOWN_X = 645                           # lower paw: left of this x
# the top of the handle: its shaded side and its outline are as dark as ink, so they belong to the
# spoon wherever they lie in here
HANDLE_TOP_AREA = [(398, 625), (405, 603), (425, 592), (450, 592), (468, 604), (478, 630), (500, 690),
                   (522, 750), (532, 772), (500, 790), (462, 790), (440, 740), (415, 680), (400, 645)]
# the handle below the lower paw and the bowl, in the potion (taken whole, then the potion's green
# round them taken out)
SPOON_LOW = [(578, 1040), (646, 1040), (664, 1100), (700, 1140), (745, 1175), (790, 1225), (812, 1272),
             (806, 1312), (760, 1330), (690, 1334), (630, 1326), (603, 1305), (594, 1250), (596, 1180),
             (590, 1100)]
HANDLE_TOP_END = 762                # the painted top of the handle ends here (the upper paw below)
HANDLE_LOW_START = 1068             # the painted rest of it starts here (below the lower paw)

# ---- what B gives: its left half of the cape, its scarf, its smile, its left ear --------------
PIECES_B = {
    'objects': [(955, 660), (923, 747), (982, 952), (614, 995), (866, 791), (902, 983), (914, 1032)],
    'face': [(699, 561), (556, 595), (794, 607), (575, 496), (799, 501), (660, 643), (994, 710)],
    'earL': [(374, 722), (426, 582)],
    'scarf': [(728, 844), (630, 876), (648, 901), (461, 755), (448, 835), (1011, 749), (976, 763),
              (1053, 759), (1026, 825), (998, 830)],
    'cloakL': [(487, 973)],
}
B_CLOAK_AREA = [(300, 830), (660, 830), (660, 1180), (300, 1180)]   # the cape's region goes on below
ORDER_B = ['objects', 'scarf', 'face', 'earL', 'cloakL']
IN_FRONT_B = [('earL', 'scarf')]

# steam painted over the cape's edges (the game's own steam moves; painted steam would not)
STEAM_A = [(1060, 860), (1185, 860), (1235, 1000), (1245, 1150), (1095, 1150), (1055, 1000)]
STEAM_B = [(315, 975), (445, 975), (455, 1130), (315, 1130)]
# the eyes of both faces (centre, radii): the closed eyes cover all four
EYES = [((556, 615), (49, 63)), ((817, 623), (54, 61)), ((554, 598), (47, 55)), ((822, 610), (53, 59))]
LIDS = [((555, 628), 44), ((818, 636), 48)]       # the closed lids: centre and half-width
INK = np.array([62, 34, 38], np.float32)


# ---- small tools ------------------------------------------------------------------------------
def poly_mask(pts):
    m = np.zeros((H, W), np.uint8)
    cv2.fillPoly(m, [np.array(pts, np.int32)], 1)
    return m.astype(bool)


def disk(r):
    return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))


def dilate(m, r):
    return cv2.dilate(m.astype(np.uint8), disk(r)).astype(bool)


def distance_to(m):
    """Distance of every pixel to the nearest pixel of `m` (0 on it)."""
    return cv2.distanceTransform((~m).astype(np.uint8), cv2.DIST_L2, cv2.DIST_MASK_PRECISE)


def side_of(p0, p1):
    yy, xx = np.mgrid[0:H, 0:W]
    (x0, y0), (x1, y1) = p0, p1
    return (x1 - x0) * (yy - y0) - (y1 - y0) * (xx - x0)   # < 0: left of the direction p0 -> p1


def holes_of(m):
    """Areas `m` encloses (not reachable from the picture's edge)."""
    outside = (~m).astype(np.uint8)
    pad = np.pad(outside, 1, constant_values=1)
    flood = pad.copy()
    cv2.floodFill(flood, np.zeros((H + 4, W + 4), np.uint8), (0, 0), 2)
    return (flood[1:-1, 1:-1] == 1)


def feather(m, r):
    return np.clip(cv2.distanceTransform(m.astype(np.uint8), cv2.DIST_L2, cv2.DIST_MASK_PRECISE) / r, 0, 1)


def inpaint(img, known, want, radius=6):
    """Colours for the `want` pixels that are not `known`, continued from the known ones."""
    holes = want & ~known
    if not holes.any():
        return img
    src = np.clip(img, 0, 255).astype(np.uint8)
    out = cv2.inpaint(src, (~known).astype(np.uint8), radius, cv2.INPAINT_TELEA).astype(np.float32)
    res = img.copy()
    res[holes] = out[holes]
    return res


def kmeans_colours(px, k):
    cv2.setRNGSeed(0)
    crit = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 60, 0.5)
    _, _, centres = cv2.kmeans(px.astype(np.float32), k, None, crit, 4, cv2.KMEANS_PP_CENTERS)
    return centres


def desteam(img, zone, ref, white=(238, 232, 222), amax=0.75, k=7, smooth=5):
    """Takes a whitish see-through veil off `zone`: each pixel is taken as one of the colours of
    the clean `ref` pixels under some veil, and the veil's strength, smoothed, is taken off."""
    w = np.array(white, np.float32)
    P = kmeans_colours(img[ref], k)
    obs = img[zone]
    best_a = np.zeros(len(obs), np.float32)
    best_r = np.full(len(obs), np.inf, np.float32)
    for p in P:
        d = w - p
        a = np.clip(((obs - p) @ d) / max(float(d @ d), 1e-3), 0, amax)
        r = np.linalg.norm(obs - ((1 - a)[:, None] * p + a[:, None] * w), axis=1)
        better = r < best_r
        best_r[better] = r[better]
        best_a[better] = a[better]
    veil = np.zeros(zone.shape, np.float32)
    veil[zone] = best_a
    wsum = cv2.GaussianBlur(zone.astype(np.float32), (0, 0), smooth)
    veil = cv2.GaussianBlur(veil, (0, 0), smooth) / np.maximum(wsum, 1e-3)
    veil *= feather(zone, 3 * smooth)
    v = veil[..., None]
    return np.clip(np.where(zone[..., None], (img - v * w) / np.maximum(1 - v, 0.25), img), 0, 255)


# ---- regions and pieces ---------------------------------------------------------------------
def region_map(img, barriers=()):
    L = cv2.cvtColor(img, cv2.COLOR_BGR2LAB)[..., 0]
    ink = (L < INK_L).astype(np.uint8)
    ink = cv2.morphologyEx(ink, cv2.MORPH_CLOSE, np.ones((INK_CLOSE, INK_CLOSE), np.uint8))
    for line in barriers:
        cv2.polylines(ink, [np.array(line, np.int32).reshape(-1, 1, 2)], False, 1, 9)
    _, lab = cv2.connectedComponents((ink == 0).astype(np.uint8), connectivity=4)
    return lab


def region_ids(lab, seeds):
    ids = set()
    for x, y in seeds:
        i = int(lab[y, x])
        if i <= 0:
            win = lab[y - 4:y + 5, x - 4:x + 5]
            vals, cnt = np.unique(win[win > 0], return_counts=True)
            if len(vals) == 0:
                raise ValueError(f'seed {x},{y} lies in ink')
            i = int(vals[cnt.argmax()])
        ids.add(i)
    return ids


def silhouette(lab, loose, bg_ids, hull_groups, outline=12, close=22):
    """Pufek's whole outline: regions inside `loose` (and not background), their outlines, the
    dark slivers between them, and everything dark inside the hulls of the small things."""
    n = lab.max()
    poly = poly_mask(loose)
    tot = np.bincount(lab.ravel(), minlength=n + 1)
    ins = np.bincount(lab.ravel(), weights=poly.ravel().astype(np.float64), minlength=n + 1)
    keep = (tot > 0) & ((tot - ins) <= 0.02 * tot)
    keep[0] = False
    keep[list(bg_ids)] = False
    core = keep[lab]
    ink = lab == 0
    fg = core | (ink & (distance_to(core) <= outline) & poly)
    closed = cv2.morphologyEx(fg.astype(np.uint8), cv2.MORPH_CLOSE, disk(close)).astype(bool)
    fg |= closed & ink & poly
    for ids in hull_groups:
        pts = cv2.findNonZero(np.isin(lab, list(ids)).astype(np.uint8))
        hm = np.zeros((H, W), np.uint8)
        cv2.fillPoly(hm, [cv2.convexHull(pts)], 1)
        fg |= dilate(hm, outline // 2) & ink & poly
    fg |= ink & (distance_to(fg) <= 3) & poly
    # small enclosed holes (between leaves and beret, in the key) are his too
    holes = holes_of(fg)
    count, hl, stats, _ = cv2.connectedComponentsWithStats(holes.astype(np.uint8), connectivity=4)
    small = np.zeros(count, bool)
    small[1:] = stats[1:, cv2.CC_STAT_AREA] < 2500
    return fg | small[hl]


def assign(lab, fg, pieces, order, in_front, outline=13):
    """Name -> mask: the regions each piece's seeds pick, and each outline pixel of `fg` to the
    piece in front among those within `outline` px (or else to the nearest piece)."""
    region_piece = {}
    for name, seeds in pieces.items():
        for i in region_ids(lab, seeds):
            region_piece[i] = name
    rank = {n: k for k, n in enumerate(order)}
    over = set(in_front)

    def front(a, b):
        if (a, b) in over:
            return True
        if (b, a) in over:
            return False
        return rank[a] < rank[b]

    core, dist = {}, {}
    for name in order:
        m = np.isin(lab, [i for i, n in region_piece.items() if n == name]) & fg
        core[name] = m
        dist[name] = distance_to(m)
    taken = np.zeros((H, W), bool)
    for m in core.values():
        taken |= m
    ys, xs = np.nonzero(fg & ~taken)
    d = np.stack([dist[n][ys, xs] for n in order], axis=1)
    choice = np.argmin(d, axis=1)
    near = d <= outline
    for k in np.nonzero(near.sum(1) > 0)[0]:
        cands = [order[j] for j in np.nonzero(near[k])[0]]
        best = cands[0]
        for c in cands[1:]:
            if front(c, best):
                best = c
        choice[k] = rank[best]
    out = {n: core[n].copy() for n in order}
    for j, n in enumerate(order):
        sel = choice == j
        out[n][ys[sel], xs[sel]] = True
    return out


def pieces_A():
    lab = region_map(A, BAR_A)
    leaves = PIECES_A['leaves']
    fg = silhouette(lab, LOOSE, region_ids(lab, BG_SEEDS_A),
                    [region_ids(lab, leaves[:1]), region_ids(lab, leaves[1:]), region_ids(lab, PIECES_A['key'])])
    p = assign(lab, fg, PIECES_A, ORDER, IN_FRONT)
    xx = np.mgrid[0:H, 0:W][1]
    p['pawU'] = p['armL'] & (side_of(*PAW_UP_CUT) < 0)
    p['pawD'] = p['armR'] & (xx < PAW_DOWN_X)
    p['armL'] &= ~p['pawU']
    p['armR'] &= ~p['pawD']
    low = poly_mask(SPOON_LOW)
    top = poly_mask(HANDLE_TOP_AREA) & (lab == 0) & ~p['hat']
    p['spoon'] |= low | top
    for n in ('cloakR', 'armL', 'armR', 'scarf', 'cloakL', 'pawD'):
        p[n] &= ~low
    for n in ('earL', 'face', 'pawU', 'armL', 'scarf'):
        p[n] &= ~top
    return p


def pieces_B():
    lab = region_map(B)
    area = poly_mask(B_CLOAK_AREA)
    for i in region_ids(lab, PIECES_B['cloakL']):
        lab[(lab == i) & ~area] = -1          # the rest of that region: potion, right cape, steam
    ids = set()
    for seeds in PIECES_B.values():
        ids |= region_ids(lab, seeds)
    core = np.isin(lab, list(ids))
    ink = lab == 0
    fg = core | (ink & (distance_to(core) <= 12))
    fg |= cv2.morphologyEx(fg.astype(np.uint8), cv2.MORPH_CLOSE, disk(22)).astype(bool) & ink
    return assign(np.maximum(lab, 0), fg, PIECES_B, ORDER_B, IN_FRONT_B)


# ---- composing --------------------------------------------------------------------------------
def cauldron_top():
    """For each column, the first row the kitchen's cauldron covers."""
    C = np.array(Image.open(CAULDRON).convert('RGBA')).astype(np.float32)
    px = 196 / 303          # the cauldron is drawn 196 units wide, standing at (388, 800)
    s, tx, ty = TO_UNITS
    ux, uy, uw, uh = 388 - 150.5 * px, 800 - 342 * px, 303 * px, 342 * px
    fx, fy, fw, fh = (ux - tx) / s, (uy - ty) / s, uw / s, uh / s
    M = np.float32([[fw / 303, 0, fx], [0, fh / 342, fy]])
    alpha = cv2.warpAffine(C[..., 3], M, (W, H), flags=cv2.INTER_LINEAR)
    top = np.full(W, H)
    for x in range(W):
        ys = np.nonzero(alpha[:, x] > 250)[0]
        if len(ys):
            top[x] = ys[0]
    return top


def seam_cut(cost, x0, x1, y0, y1):
    """Cheapest top-to-bottom path through cost[y0:y1, x0:x1]: the seam's x in each row."""
    c = cost[y0:y1, x0:x1].astype(np.float64)
    h, w = c.shape
    acc = c.copy()
    back = np.zeros((h, w), np.int64)
    for y in range(1, h):
        prev = acc[y - 1]
        cand = np.stack([np.r_[np.inf, prev[:-1]], prev, np.r_[prev[1:], np.inf]])
        k = cand.argmin(0)
        acc[y] += cand[k, np.arange(w)]
        back[y] = np.arange(w) + k - 1
    xs = np.zeros(h, np.int64)
    xs[-1] = acc[-1].argmin()
    for y in range(h - 1, 0, -1):
        xs[y - 1] = back[y, xs[y]]
    return xs + x0


def lid_line(canvas, centre, half, sag=13, width=8.5):
    """A closed eye: a soft downward arc, thick in the middle and thin at the ends."""
    cx, cy = centre
    n = 120
    for i in range(n + 1):
        t = i / n * 2 - 1
        x = cx + half * t
        y = cy + sag * (1 - t * t) - sag * 0.2
        r = width / 2 * (0.35 + 0.65 * (1 - t * t) ** 0.6)
        cv2.circle(canvas, (int(round(x * 16)), int(round(y * 16))), int(round(r * 16)), 255, -1,
                   cv2.LINE_AA, shift=4)


def axis_rows(mask, y0, y1):
    """A straight line x = k*y + c through the middle of `mask` in rows y0..y1."""
    ys = np.arange(y0, y1)
    xs = np.array([np.nonzero(mask[y])[0].mean() for y in ys])
    k, c = np.polyfit(ys, xs, 1)
    return k, c


def spoon_piece(a, painted, yy):
    low = poly_mask(SPOON_LOW)
    green = (a[..., 1] > a[..., 0] + 22) & (a[..., 1] > a[..., 2] + 20)
    painted = painted & ~(low & green & (yy > 1060))
    painted = painted & ((yy <= HANDLE_TOP_END) | (yy >= HANDLE_LOW_START))
    k0, c0 = axis_rows(painted, 690, HANDLE_TOP_END - 4)
    k1, c1 = axis_rows(painted, HANDLE_LOW_START + 2, HANDLE_LOW_START + 40)
    p0 = np.array([k0 * HANDLE_TOP_END + c0, HANDLE_TOP_END], np.float64)
    p1 = np.array([k1 * HANDLE_LOW_START + c1, HANDLE_LOW_START], np.float64)
    S = np.arange(-36, 37)

    def section(k, c, yc):
        """The handle's cross-section square to its axis: median colours along a clean stretch."""
        d = np.array([k, 1.0])
        d /= np.linalg.norm(d)
        nn = np.array([d[1], -d[0]])
        centre = np.array([k * yc + c, float(yc)])
        prof = np.zeros((len(S), 3), np.float32)
        cover = np.zeros(len(S), np.float32)
        T = np.arange(-12, 13)
        for i, sv in enumerate(S):
            xi = np.round(centre[0] + T * d[0] + sv * nn[0]).astype(int)
            yi = np.round(centre[1] + T * d[1] + sv * nn[1]).astype(int)
            on = painted[yi, xi]
            cover[i] = on.mean()
            if on.any():
                prof[i] = np.median(a[yi[on], xi[on]], axis=0)
        return prof, cover

    prof0, cover0 = section(k0, c0, 725)
    prof1, cover1 = section(k1, c1, HANDLE_LOW_START + 22)
    u = p1 - p0
    length = np.linalg.norm(u)
    u /= length
    n = np.array([u[1], -u[0]])
    rx = np.arange(W)[None, :] - p0[0]
    ry = yy - p0[1]
    t = rx * u[0] + ry * u[1]
    sd = rx * n[0] + ry * n[1]
    si = np.clip(np.round(sd).astype(int) - S[0], 0, len(S) - 1)
    band = (np.abs(sd) <= S[-1]) & (t > -22) & (t < length + 22)
    w = np.clip(t / length, 0, 1)[..., None]
    new_rgb = prof0[si] * (1 - w) + prof1[si] * w
    new_a = (cover0[si] * (1 - w[..., 0]) + cover1[si] * w[..., 0]) * band
    # where the two meet, the painted handle comes in gradually over the new one
    blend = np.clip(np.minimum(HANDLE_TOP_END - yy, yy - HANDLE_LOW_START) / 18.0, 0, 1)
    blend = np.where((yy > HANDLE_TOP_END - 18) & (yy < HANDLE_TOP_END + 1), blend, 1)
    blend = np.where((yy >= HANDLE_LOW_START) & (yy < HANDLE_LOW_START + 18),
                     (yy - HANDLE_LOW_START) / 18.0, blend)
    wp = (painted * blend)[..., None]
    has_new = (new_a > 0)[..., None]
    rgb = np.where(has_new, a * wp + new_rgb * (1 - wp), a)
    rgb = np.where(painted[..., None] & ~has_new, a, rgb)
    alpha = np.maximum(painted * blend, new_a)
    alpha = np.where(painted & (new_a <= 0), 1.0, alpha).astype(np.float32)
    alpha *= 1 - 0.75 * np.clip((yy - 1262) / 70.0, 0, 1)        # into the potion
    return rgb, alpha


def compose(pa, pb):
    a = A[..., ::-1].astype(np.float32)
    b = B[..., ::-1].astype(np.float32)
    yy, xx = np.mgrid[0:H, 0:W]
    above = yy < (cauldron_top()[xx] + 25)
    out = {}

    zA = poly_mask(STEAM_A) & pa['cloakR']
    a = desteam(a, zA, pa['cloakR'] & ~dilate(zA, 6) & (xx > 880))
    zB = poly_mask(STEAM_B) & pb['cloakL']
    b = desteam(b, zB, pb['cloakL'] & ~dilate(zB, 6))

    # head: A's face and beret, and B's cheek where A's spoon covers it
    face_hat = pa['face'] | pa['hat']
    head = face_hat | (pa['spoon'] & pb['face'])
    rgb = np.where(face_hat[..., None], a, b)
    scarf_any = pa['scarf'] | pb['scarf']
    want = head | (dilate(head, 18) & scarf_any) | (dilate(pa['hat'], 14) & (pa['leaves'] | pa['key']))
    out['head'] = (inpaint(rgb, head, want), want)

    for name, m, src in (('ear-left', pb['earL'], b), ('ear-right', pa['earR'], a)):
        want = m | (dilate(m, 16) & head)
        out[name] = (inpaint(src, m, want), want)
    out['leaves'] = (a, pa['leaves'])
    out['key'] = (a, pa['key'])

    # B's smile over A's face: wherever the two faces differ, soft at the edges where they match
    both = pa['face'] & pb['face']
    diff = cv2.GaussianBlur(np.abs(a - b).max(-1), (0, 0), 2) > 14
    core = dilate(diff & both, 12) & pb['face']
    alpha = np.clip(cv2.GaussianBlur(core.astype(np.float32), (0, 0), 4) * 1.6, 0, 1) * pb['face']
    out['smile'] = (b, alpha)

    # closed eyes: the skin under all four eyes, a lid line on each
    eyes = np.zeros((H, W), np.uint8)
    for (cx, cy), (rx, ry) in EYES:
        cv2.ellipse(eyes, (cx, cy), (rx + 7, ry + 7), 0, 0, 360, 1, -1)
    eyes = eyes.astype(bool)
    skin = inpaint(out['head'][0], out['head'][1] & ~eyes, eyes, radius=12)
    skin = cv2.GaussianBlur(skin, (0, 0), 3) * eyes[..., None] + skin * ~eyes[..., None]
    lids = np.zeros((H, W), np.uint8)
    for c, half in LIDS:
        lid_line(lids, c, half)
    lid_a = lids.astype(np.float32) / 255
    out['eyes-closed'] = (skin * (1 - lid_a[..., None]) + INK * lid_a[..., None],
                          np.maximum(feather(eyes, 5), lid_a))

    # body: B's left half of the cape, A's right half, the scarf from both, the chest between
    cloakL = pb['cloakL'] & above
    cloakR = pa['cloakR'] & above
    seam_x = np.full(H, 620)
    cost = np.abs(a - b).max(-1) + 400 * ~(pa['scarf'] & pb['scarf'])
    seam_x[740:935] = seam_cut(cost, 560, 700, 740, 935)
    from_b = xx < seam_x[yy]
    scarf = (pb['scarf'] & from_b) | (pa['scarf'] & ~from_b)
    scarf_rgb = np.where(from_b[..., None], b, a)
    solid = cloakL | cloakR | scarf
    chest = np.zeros((H, W), bool)
    for y in range(860, H):
        xs = np.nonzero(solid[y, 450:1010])[0]
        if len(xs) >= 2:
            chest[y, 450 + xs[0]:450 + xs[-1] + 1] = True
    chest &= above & ~solid & (yy > 870)
    # the chest's fur: in shadow under the scarf, warm in the middle, darker by the cape
    t = np.clip(distance_to(scarf) / 60, 0, 1)[..., None]
    base = np.array([198, 130, 66], np.float32) * (1 - t) + np.array([229, 170, 88], np.float32) * t
    occl = np.clip(1 - distance_to(cloakL | cloakR) / 34, 0, 1)[..., None] * 0.35
    chest_rgb = base * (1 - occl) + np.array([170, 104, 52], np.float32) * occl
    rgb = np.where(chest[..., None], chest_rgb, 0)
    rgb = np.where(cloakL[..., None], b, rgb)
    rgb = np.where(cloakR[..., None], a, rgb)
    rgb = np.where(scarf[..., None], scarf_rgb, rgb)
    out['body'] = (rgb, (solid | chest) & above)
    out['scarf'] = (scarf_rgb, scarf & above)

    out['spoon'] = spoon_piece(a, pa['spoon'], yy)
    d_up = -side_of(*PAW_UP_CUT) / np.hypot(PAW_UP_CUT[1][0] - PAW_UP_CUT[0][0],
                                            PAW_UP_CUT[1][1] - PAW_UP_CUT[0][1])
    out['paw-up'] = (a, pa['pawU'] * np.clip(d_up / 14, 0, 1))
    out['paw-down'] = (a, pa['pawD'] * np.clip((PAW_DOWN_X - xx) / 14, 0, 1))
    return out


def save(name, rgb, alpha, pad=6):
    """Crops, scales to 2.5 px per unit (colours un-mixed from the edge's transparency) and saves;
    returns the rectangle the piece covers in scene units."""
    alpha = alpha.astype(np.float32)
    ys, xs = np.nonzero(alpha > 0.004)
    x0, x1 = max(xs.min() - pad, 0), xs.max() + pad + 1
    y0, y1 = max(ys.min() - pad, 0), ys.max() + pad + 1
    s = TO_UNITS[0] * PX_PER_UNIT
    w, h = int(round((x1 - x0) * s)), int(round((y1 - y0) * s))
    pre = cv2.resize(rgb[y0:y1, x0:x1] * alpha[y0:y1, x0:x1, None], (w, h), interpolation=cv2.INTER_AREA)
    al = cv2.resize(alpha[y0:y1, x0:x1], (w, h), interpolation=cv2.INTER_AREA)
    col = pre / np.maximum(al[..., None], 1e-4)
    px = np.dstack([np.clip(col, 0, 255), np.clip(al * 255, 0, 255)]).round().astype(np.uint8)
    Image.fromarray(px, 'RGBA').save(OUT / f'kitchen-pufek-{name}.webp', 'WEBP', quality=92, method=6)
    sx, tx, ty = TO_UNITS
    return x0 * sx + tx, y0 * sx + ty, (x1 - x0) * sx, (y1 - y0) * sx


def debug(name, img, pieces):
    if not DEBUG:
        return
    vis = (img * 0.45).astype(np.float32)
    rng = np.random.default_rng(3)
    for m in pieces.values():
        vis[m] = 0.45 * img[m] + 0.55 * rng.integers(60, 255, 3)
    cv2.imwrite(str(DEBUG / name), vis[0:1400, 200:1400].astype(np.uint8))


if __name__ == '__main__':
    pa = pieces_A()
    pb = pieces_B()
    debug('pieces-1.png', A, pa)
    debug('pieces-2.png', B, pb)
    names = {'body': 'body', 'scarf': 'scarf', 'ear-left': 'earLeft', 'ear-right': 'earRight',
             'head': 'head', 'smile': 'smile', 'eyes-closed': 'eyesClosed', 'leaves': 'leaves',
             'key': 'key', 'spoon': 'spoon', 'paw-up': 'pawUp', 'paw-down': 'pawDown'}
    pieces = compose(pa, pb)
    for file, key in names.items():
        x, y, w, h = save(file, *pieces[file])
        print(f'  {key}: piece(…, {{ x: {x:.2f}, y: {y:.2f}, width: {w:.2f}, height: {h:.2f} }}),')
