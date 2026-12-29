"""The alchemist's book after the player's second design (docs/ksiega-alchemika-2.jpg, 2548 x 1536):
a dark leather book with gold corners on a desk, night-sky banners over its pages, leather
buttons, gem frames and painted icons. Everything is cut from that one picture; whatever is
written in it (titles, tasks, notes, labels) is taken out, as the game writes its own.

Into src/assets/book/:

* book-spread.webp: the open book, empty, on a transparent ground (the desk taken away), with
  the ribbons hanging from it, over the pages the cover's leather band (dipping at the spine,
  where the pages' top edges curve down into the gutter) and, under the pages, the cover's
  leather band, gold corners and the strap at the spine (2484 x 1521, the design's box from
  (25, 15)). On its pages the writing, the cards, the banners, the bookmarks and the page
  numbers are gone and parchment is back: its smooth colour spread in from the paper round them
  (push-pull) with the grain of a clean stretch of the page over it (round the spine, only below
  the pages' top edges); the dotted line the design draws down the left page by the gutter is
  painted out too. Under the bookmarks on the right the book's side is the left side mirrored
  (binding, gold corners, edges of the pages), but for the loose sheet sticking out on the
  left.
* book-page.webp: one page for phones, the outer halves of the two pages joined (1264 x 1521),
  without the diamonds on its sides (a phone stretches the sides).
* banner-plan.webp, banner-knowledge.webp: the banners of the two pages, their titles taken
  out (the sky filled in from round the letters); soft where their sky fades into the paper. The
  page's corner vines drawn over their faded ends are painted out (in the game the banners lie
  below the vines), and nothing of the page's top edge or of the binding that their boxes reach
  is kept.
* tag.webp (the tag before a section), button.webp (a leather button), checkbox.webp,
  panel.webp ("add a new block": its sky, plaque, compass and four empty gem buttons),
  page-number.webp (the flourished line round a page number, made even). The light card, the
  gold frame with gems and the sheet of paper are still cut but no longer written (RETIRED):
  since 0.48 the cards are the third design's sheets (art/v48).
* tab-*.webp: the six bookmarks with their names (the open one's glow toned down: the game
  lights the open one itself).
* icon-*.webp and pin-crystal.webp: the painted icons.

Pieces lying on the paper get a soft alpha from how much they differ from the paper under them
(its colour learnt from the paper round them), their colours with the paper taken out.

It prints where each piece was in the design (for the CSS). Run from the repository root:
python3 art/v47/book_assets.py (OpenCV, Pillow, numpy).
"""
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

SRC = 'docs/ksiega-alchemika-2.jpg'
OUT = Path('src/assets/book')
MOCK = cv2.imread(SRC).astype(np.float32)  # BGR
H, W = MOCK.shape[:2]
LUMA = cv2.cvtColor(MOCK.astype(np.uint8), cv2.COLOR_BGR2GRAY)
PAPER = np.zeros((H, W), np.uint8)  # the two pages' paper, inside their edges
PAPER[50:1400, 140:1250] = 1
PAPER[50:1400, 1270:2390] = 1
BOX = (25, 15)  # where the spread's picture starts in the design


# ----- tools -----

def push_pull(img, known):
    """`img` filled where `known` is 0 with a smooth spread of the colours where it is 1."""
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


def tiled(texture, h, w):
    """A texture repeated, mirrored every other time so that it has no seams."""
    t = np.concatenate([texture, texture[:, ::-1]], axis=1)
    t = np.concatenate([t, t[::-1]], axis=0)
    return np.tile(t, (h // t.shape[0] + 1, w // t.shape[1] + 1, 1))[:h, :w]


def parchment_low(mask):
    """The paper's smooth colour everywhere, learnt from bright paper outside `mask`."""
    known = ((PAPER == 1) & (mask == 0) & (LUMA > 175)).astype(np.float32)
    return push_pull(MOCK, known)


_patch = MOCK[380:960, 560:900]  # a clean stretch of the left page
GRAIN = _patch - cv2.GaussianBlur(_patch, (0, 0), 6)


def rounded(w, h, r, feather=0.8):
    """A rounded rectangle's alpha, antialiased."""
    m = np.zeros((h * 4, w * 4), np.uint8)
    cv2.rectangle(m, (r * 4, 0), ((w - r) * 4 - 1, h * 4 - 1), 255, -1)
    cv2.rectangle(m, (0, r * 4), (w * 4 - 1, (h - r) * 4 - 1), 255, -1)
    for cx, cy in [(r, r), (w - r, r), (r, h - r), (w - r, h - r)]:
        cv2.circle(m, (cx * 4, cy * 4), r * 4, 255, -1)
    m = cv2.resize(m, (w, h), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    return cv2.GaussianBlur(m, (0, 0), feather)


# pieces the game no longer uses (since 0.48 the cards are the third design's sheets, art/v48)
RETIRED = {'card.webp', 'frame-thin.webp', 'frame-gems.webp'}


def save(name, bgr, alpha, lossless=False):
    if name in RETIRED:
        return
    rgba = np.dstack([np.clip(bgr, 0, 255)[..., ::-1], np.clip(alpha * 255, 0, 255)]).astype(np.uint8)
    Image.fromarray(rgba, 'RGBA').save(OUT / name, lossless=lossless, quality=88, alpha_quality=100, method=6)


def trim(bgr, alpha, pad=2):
    ys, xs = np.nonzero(alpha > 0.01)
    t, b = max(0, ys.min() - pad), ys.max() + 1 + pad
    l, r = max(0, xs.min() - pad), xs.max() + 1 + pad
    return bgr[t:b, l:r], alpha[t:b, l:r], (l, t)


def paper_under(box):
    x0, y0, x1, y1 = box
    mask = np.zeros((H, W), np.uint8)
    mask[max(0, y0 - 2):y1 + 2, max(0, x0 - 2):x1 + 2] = 1
    return parchment_low(mask)[y0:y1, x0:x1]


def cut(box, t0=16, t1=55, solid=50, fill_holes=True, near=25):
    """A piece lying on the paper: a soft alpha from how much it differs from the paper."""
    x0, y0, x1, y1 = box
    img = MOCK[y0:y1, x0:x1].copy()
    P = paper_under(box)
    d = np.sqrt(((img - P) ** 2).sum(-1))
    core = (d > solid).astype(np.uint8)
    count, labels, stats, _ = cv2.connectedComponentsWithStats(core, 8)
    if count > 1:
        core = (labels == 1 + np.argmax(stats[1:, 4])).astype(np.uint8)
    filled = core
    if fill_holes:
        contours, _ = cv2.findContours(core, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
        filled = np.zeros_like(core)
        cv2.drawContours(filled, contours, -1, 1, -1)
    soft = np.clip((d - t0) / (t1 - t0), 0, 1) * cv2.dilate(filled, np.ones((near, near), np.uint8))
    alpha = cv2.GaussianBlur(np.maximum(filled.astype(np.float32), soft), (0, 0), 0.6)
    return unmix(img, P, alpha), alpha, filled


def unmix(img, paper, alpha):
    """The piece's own colours, the paper showing through its soft edge taken out."""
    a = np.maximum(alpha, 1e-3)[..., None]
    return np.clip(np.where(alpha[..., None] > 0.02, (img - (1 - alpha[..., None]) * paper) / a, img), 0, 255)


def letters(bgr, rect, bright=True, threshold=150, grow=7):
    """The letters of a label inside `rect` (the piece's own coordinates), light or dark."""
    m = np.zeros(bgr.shape[:2], np.uint8)
    x0, y0, x1, y1 = rect
    lum = bgr[y0:y1, x0:x1].mean(-1)
    m[y0:y1, x0:x1] = (lum > threshold if bright else lum < threshold).astype(np.uint8)
    return cv2.dilate(m, np.ones((grow, grow), np.uint8))


def erase(bgr, region, keep, grain=0.0):
    """`region` filled from what is round it inside `keep`, smoothly (with a little grain)."""
    known = ((region == 0) & (keep == 1)).astype(np.float32)
    smooth = push_pull(bgr, known)
    if grain:
        smooth = smooth + tiled(GRAIN, bgr.shape[0], bgr.shape[1]) * grain
    return np.where(region[..., None] == 1, smooth, bgr)


def report(name, box, size):
    print(f'{name}: {size[0]} x {size[1]} at ({box[0]}, {box[1]}) in the design')


# ----- the book, and what is cut from it -----

def silhouette():
    """The book and its ribbons, apart from the desk (GrabCut at half size)."""
    s = 0.5
    small = cv2.resize(MOCK.astype(np.uint8), None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
    mask = np.full(small.shape[:2], cv2.GC_BGD, np.uint8)

    def rect(x0, y0, x1, y1, value):
        mask[int(y0 * s):int(y1 * s), int(x0 * s):int(x1 * s)] = value

    rect(10, 6, 2530, 1470, cv2.GC_PR_BGD)
    rect(22, 15, 2514, 1458, cv2.GC_PR_FGD)
    rect(60, 50, 2470, 1415, cv2.GC_FGD)
    for x0, x1 in [(866, 954), (976, 1054), (1390, 1480), (1490, 1556), (1580, 1630)]:  # ribbons
        rect(x0, 1440, x1, 1536, cv2.GC_PR_FGD)
        rect(x0 + 14, 1450, x1 - 14, 1500, cv2.GC_FGD)
    cv2.grabCut(small, mask, None, np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_MASK)
    fg = ((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD)).astype(np.uint8)
    fg = cv2.morphologyEx(fg, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    count, labels, stats, _ = cv2.connectedComponentsWithStats(fg, 8)
    keep = np.zeros_like(fg)
    for label in range(1, count):
        if stats[label][4] > 300:
            keep[labels == label] = 1
    contours, _ = cv2.findContours(keep, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    filled = np.zeros_like(keep)
    cv2.drawContours(filled, contours, -1, 1, -1)
    big = cv2.resize(filled.astype(np.float32), (W, H), interpolation=cv2.INTER_LINEAR)
    big = np.clip(cv2.GaussianBlur(big, (0, 0), 1.0), 0, 1)
    # under the pages the book goes on: the edges of the pages, the cover's leather band with its
    # stitches, the gold corners and the strap at the spine. They are as dark as the desk, so
    # GrabCut took them for it; their outline is drawn instead (supersampled for a soft edge).
    bottom = np.array([
        (27, 1400), (27, 1476), (31, 1484), (40, 1489), (206, 1489), (214, 1484), (219, 1479),
        (1170, 1479), (1174, 1487), (1190, 1494), (1230, 1498), (1300, 1498), (1340, 1494),
        (1356, 1487), (1360, 1479), (2318, 1479), (2324, 1485), (2333, 1489), (2490, 1489),
        (2500, 1486), (2506, 1478), (2508, 1400)], np.float32)
    fine = np.zeros((H * 4, W * 4), np.uint8)
    cv2.fillPoly(fine, [np.int32(bottom * 4)], 255)
    cover = cv2.resize(fine, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    cover = cv2.GaussianBlur(cover, (0, 0), 0.6)
    # over the pages, the same: the cover's leather band with its stitches between the top gold
    # corners, rising at the spine's shoulders and dipping between them, where the pages' top
    # edges curve down into the gutter. Its top edge is the dark line where it meets the desk,
    # found down each column (the desk's tone above it, the line darker than that)
    alpha = np.maximum(big, cover)
    alpha = np.maximum(alpha, top_band())
    # the red ribbon on the right reaches the picture's bottom edge, so filling the outline closed
    # the notch of its forked end over the desk: opened again
    notch = np.array([(1437, 1503), (1452, 1515), (1464, 1526), (1469, 1536), (1420, 1536), (1424, 1525),
                      (1430, 1515)], np.float32)
    fine[:] = 0
    cv2.fillPoly(fine, [np.int32(notch * 4)], 255)
    cut = cv2.GaussianBlur(cv2.resize(fine, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32) / 255, (0, 0), 0.6)
    return alpha * (1 - cut)


TOP_BAND = (60, 2470)  # across the top, with the gold corners' arms along it
SPARK = (2120, 2166)  # a spark of light on the desk at the band's edge, on the right


def top_band():
    """The cover's leather band over the pages (as alpha): down to below the pages' top edges,
    its top edge traced along the dark line where it meets the desk, smoothed, supersampled."""
    x0, x1 = TOP_BAND
    xs = np.arange(x0, x1)
    edge = np.full(len(xs), np.nan)
    for i, x in enumerate(xs):
        column = LUMA[0:60, x].astype(np.float32)
        threshold = min(np.median(column[4:11]) - 9, 44)
        below = np.nonzero(column[10:50] < threshold)[0]
        if len(below):
            edge[i] = 10 + below[0]
    edge[(xs >= SPARK[0]) & (xs < SPARK[1])] = np.nan  # (the spark's glow hides the line)
    known = ~np.isnan(edge)  # (and a faint stretch of it)
    edge = np.interp(xs, xs[known], edge[known])
    edge = cv2.medianBlur(edge.astype(np.float32).reshape(1, -1), 5).ravel()
    edge = np.convolve(np.pad(edge, 2, mode='edge'), np.ones(5) / 5, mode='valid')
    # (not above the picture's box, which starts at the gold corners' top: BOX)
    edge = np.maximum(edge, BOX[1] + 1.6)
    outline = [(x, y - 0.5) for x, y in zip(xs, edge)] + [(x1 - 1, 70), (x0, 70)]
    fine = np.zeros((H * 4, W * 4), np.uint8)
    cv2.fillPoly(fine, [np.int32(np.array(outline, np.float32) * 4)], 255)
    band = cv2.resize(fine, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    return cv2.GaussianBlur(band, (0, 0), 0.6)


def no_rule(img):
    """The dotted line the design draws down the left page right by the gutter (with its star map):
    in the game it ran beside the writing like a crease of its own. Painted out, the paper round
    it spread over it."""
    x0, x1, y0, y1 = 1219, 1234, 360, 890
    area = np.clip(img[y0:y1, x0:x1], 0, 255).astype(np.uint8)
    luma = cv2.cvtColor(area, cv2.COLOR_BGR2GRAY).astype(np.float32)
    paper = cv2.medianBlur(luma.astype(np.uint8), 9).astype(np.float32)
    line = ((paper - luma) > 5).astype(np.uint8)
    line[:, :5] = 0
    line[:, -5:] = 0
    line = cv2.dilate(line, np.ones((3, 3), np.uint8))
    img[y0:y1, x0:x1] = cv2.inpaint(area, line, 3, cv2.INPAINT_TELEA).astype(np.float32)
    return img


def no_spark(img):
    """The spark of light on the desk at the band's top edge, on the right (its glow lies over the
    band's edge): the band there taken from either side of it."""
    (x0, x1), y0, y1 = SPARK, 8, 28
    t = np.linspace(0, 1, x1 - x0)[None, :, None]
    img[y0:y1, x0:x1] = img[y0:y1, x0 - 1:x0] * (1 - t) + img[y0:y1, x1:x1 + 1] * t
    return img


BANNERS = {
    # name: (box, the frame's box, regions where the page's vines are painted out of it, title,
    #        the ornaments outside the frame (boxes), the ends where its sky fades into the paper)
    'banner-plan': ((200, 54, 1246, 250), (296, 82, 1232, 214), [(200, 54, 340, 118)], (380, 108, 1012, 182),
                    [(600, 54, 720, 100), (600, 200, 720, 250)], [(200, 54, 330, 250)]),
    'banner-knowledge': ((1286, 54, 2330, 246), (1300, 82, 2262, 214),
                         [(2205, 54, 2330, 130), (2290, 54, 2330, 250)], (1520, 108, 2095, 182),
                         [(1670, 54, 1950, 100), (1760, 205, 1960, 236), (1296, 200, 1320, 246)],
                         [(2240, 54, 2330, 246)]),
}


def disc(radius):
    return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * radius + 1, 2 * radius + 1))


def banner(name):
    """A banner of night sky, its title taken out. Only the banner itself is kept: its frame and
    what is right next to it, its ornaments, and the ends where its sky fades into the paper (in
    the sky's own colour, thinning out towards the picture's edge), so that laid on any page it
    joins the paper smoothly, with nothing of the design's page round it."""
    (x0, y0, x1, y1), (cx0, cy0, cx1, cy1), vines, (tx0, ty0, tx1, ty1), ornaments, ends = BANNERS[name]
    mask = np.zeros((H, W), np.uint8)
    mask[y0:y1, x0:x1] = 1
    P = parchment_low(mask)[y0:y1, x0:x1]
    img = MOCK[y0:y1, x0:x1].copy()
    # the page's vines drawn over the banner's faded end: painted out of it, the sky (or the paper)
    # round them spread over them, so that the banner's end fades evenly
    for vx0, vy0, vx1, vy1 in vines:
        region = np.zeros(img.shape[:2], np.uint8)
        region[vy0 - y0:vy1 - y0, vx0 - x0:vx1 - x0] = 1
        darker = P.mean(-1) - img.mean(-1)
        brown = (img[..., 2] - img[..., 0]) - (P[..., 2] - P[..., 0])
        vine = cv2.dilate(((darker > 30) & (brown > -6) & (region == 1)).astype(np.uint8), np.ones((5, 5), np.uint8))
        img = np.where(vine[..., None] == 1, push_pull(img, (vine == 0).astype(np.float32)), img)
    h, w = img.shape[:2]
    d = np.sqrt(((img - P) ** 2).sum(-1))
    img_before_title = img.copy()
    # the framed part: far from the paper, its largest blob, holes filled
    solid = (d > 55).astype(np.uint8)
    inside = np.zeros_like(solid)
    inside[cy0 - y0:cy1 - y0, cx0 - x0:cx1 - x0] = 1
    solid &= inside
    count, labels, stats, _ = cv2.connectedComponentsWithStats(solid, 8)
    solid = (labels == 1 + np.argmax(stats[1:, 4])).astype(np.uint8)
    contours, _ = cv2.findContours(solid, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    filled = np.zeros_like(solid)
    cv2.drawContours(filled, contours, -1, 1, -1)
    # the frame's own edge (its last pixel or two, softly) and its ornaments in their boxes; not
    # the shade the design's page has round the frame, which laid on another page would be a
    # smudge round the banner's ends (nor the shade of the gutter, the edge of the page)
    allowed = cv2.dilate(filled, disc(2))
    for ox0, oy0, ox1, oy1 in ornaments:
        allowed[oy0 - y0:oy1 - y0, ox0 - x0:ox1 - x0] = 1
    soft = np.clip((d - 18) / (60 - 18), 0, 1) * allowed
    # the ends where the sky fades into the paper: how far each pixel is from the paper towards the
    # night sky next to it, and the little stars in it
    night = (filled & (img.mean(-1) < 105)).astype(np.float32)
    S = push_pull(img, night)
    fade_zone = np.zeros((h, w), np.uint8)
    for ex0, ey0, ex1, ey1 in ends:
        fade_zone[ey0 - y0:ey1 - y0, ex0 - x0:ex1 - x0] = 1
    fade_zone &= 1 - filled
    toward = P - S
    t = ((P - img) * toward).sum(-1) / np.maximum((toward ** 2).sum(-1), 1)
    fade = np.clip((t - 0.06) / 0.94, 0, 1) * fade_zone
    stars = np.clip((img.mean(-1) - P.mean(-1) - 14) / 30, 0, 1) * fade_zone
    xs = np.arange(w)[None, :].astype(np.float32)
    outer = np.ones((h, w), np.float32)
    for ex0, ey0, ex1, ey1 in ends:  # (thinning out towards the picture's outer end)
        if ex0 - x0 <= 2:
            outer = np.minimum(outer, np.clip(xs / 46, 0, 1) ** 1.3)
        if x1 - ex1 <= 2:
            outer = np.minimum(outer, np.clip((w - 1 - xs) / 46, 0, 1) ** 1.3)
    fade, stars = fade * outer, stars * outer
    alpha = np.maximum(filled.astype(np.float32), np.maximum(soft, np.maximum(fade, stars)))
    # what the frame and its ornaments enclose is the banner's (as the full moon on the top bar)
    body = (alpha > 0.45).astype(np.uint8)
    contours, hierarchy = cv2.findContours(body, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    holes = np.zeros_like(body)
    for contour, (_, _, _, parent) in zip(contours, hierarchy[0]):
        if parent >= 0 and cv2.contourArea(contour) < 4000:
            cv2.drawContours(holes, [contour], -1, 1, -1)
    alpha = np.maximum(alpha, holes.astype(np.float32))
    # nothing at the picture's own edges
    ramp = np.ones((h, w), np.float32)
    for i in range(6):
        k = (i + 0.5) / 6
        ramp[i, :] = np.minimum(ramp[i, :], k)
        ramp[-1 - i, :] = np.minimum(ramp[-1 - i, :], k)
        ramp[:, i] = np.minimum(ramp[:, i], k)
        ramp[:, -1 - i] = np.minimum(ramp[:, -1 - i], k)
    alpha = cv2.GaussianBlur(alpha * ramp, (0, 0), 0.6)
    # the title goes: the whole band it is written in, filled from the sky above and below it,
    # with a little grain and a few small stars so that the sky goes on
    band = np.zeros(img.shape[:2], np.uint8)
    band[ty0 - y0:ty1 - y0, tx0 - x0:tx1 - x0] = 1
    sky = filled & (img.mean(-1) < 105).astype(np.uint8)  # the night, not the gold frame round it
    img = erase(img, band, sky)
    rng = np.random.default_rng(7)
    noise = cv2.GaussianBlur(rng.normal(0, 3.2, img.shape[:2]).astype(np.float32), (0, 0), 0.7)
    starfield = np.zeros(img.shape[:2], np.float32)
    bh, bw = ty1 - ty0, tx1 - tx0
    for _ in range(bw * bh // 2600):
        sx, sy = rng.integers(tx0 - x0, tx1 - x0), rng.integers(ty0 - y0 + 4, ty1 - y0 - 4)
        starfield[sy, sx] = rng.uniform(90, 200)
    starfield = cv2.GaussianBlur(starfield, (0, 0), 0.8) * 3
    texture = (noise + starfield)[..., None] * np.array([1.0, 0.95, 0.85])[None, None, :]
    img = np.where(band[..., None] == 1, img + texture, img)
    color = unmix(img, P, alpha)
    # in the fade, the sky's own colour (the stars as they are), not a grey mixed with the paper
    sky_share = np.clip((1 - alpha) * 1.6, 0, 1) * (fade_zone == 1) * (stars < 0.2)
    color = color * (1 - sky_share[..., None]) + S * sky_share[..., None]
    # just outside the frame, its last soft pixel or two in the frame's own edge colour (unmixed
    # against the design's paper they came out lighter than the page by the gutter: a pale rim)
    ring = ((cv2.dilate(filled, disc(4)) == 1) & (filled == 0) & (fade_zone == 0)).astype(np.uint8)
    for ox0, oy0, ox1, oy1 in ornaments:
        ring[oy0 - y0:oy1 - y0, ox0 - x0:ox1 - x0] = 0
    edge_colour = push_pull(img, filled.astype(np.float32))
    color = np.where(ring[..., None] == 1, edge_colour, color)
    save(f'{name}.webp', color, alpha)
    report(name, (x0, y0), (x1 - x0, y1 - y0))
    return page_trace(img_before_title, P, filled, d, name, (x0, y0, cy0)), (x0, y0)


# the ornament on each banner's top bar (x0, x1): above the bar the empty book keeps the page
TOP_ORNAMENT = {'banner-plan': (640, 760), 'banner-knowledge': (1670, 1950)}


def page_trace(img, P, filled, d, name, origin):
    """What the empty book paints over where a banner was on the design's page: everything of it,
    broadly (its frame and what is near it, its faded sky), but not the page's edge above it."""
    x0, y0, cy0 = origin
    blue = (img[..., 0] - img[..., 2]) - (P[..., 0] - P[..., 2])
    fade = np.clip((blue - 8) / 50, 0, 1)
    near = cv2.dilate(filled, np.ones((41, 41), np.uint8)) | cv2.dilate((fade > 0.05).astype(np.uint8), np.ones((15, 15), np.uint8))
    soft = np.clip((d - 16) / (60 - 16), 0, 1) * near
    alpha = np.maximum(filled.astype(np.float32), np.maximum(soft, fade))
    count, labels, stats, _ = cv2.connectedComponentsWithStats((alpha > 0.15).astype(np.uint8), 8)
    body = (labels == 1 + np.argmax(stats[1:, 4])).astype(np.uint8)
    alpha = alpha * np.clip(cv2.GaussianBlur(cv2.dilate(body, np.ones((9, 9), np.uint8)).astype(np.float32), (0, 0), 2) * 1.5, 0, 1)
    ox0, ox1 = TOP_ORNAMENT[name]
    above = np.zeros(alpha.shape, np.float32)
    above[:cy0 - y0 - 4] = 1
    above[:, ox0 - x0:ox1 - x0] = 0
    above = cv2.GaussianBlur(above, (0, 0), 2)
    sky_end = np.clip(fade * 4, 0, 1) * np.clip((img.mean(-1) - 80) / 30, 0, 1)
    alpha = alpha * (1 - above * (1 - sky_end))
    return cv2.GaussianBlur(alpha, (0, 0), 0.6)


SPINE_DIP = (1100, 1440)  # where the pages' top edges curve down into the gutter


def under_the_band():
    """Where the pages may be painted over: everywhere but, round the spine, above the pages' top
    edges (the leather band dipping into the gutter, and the edge's own line just below it). The
    banners' boxes reach up there, and painting them over had cut the dip into a square notch."""
    x0, x1 = SPINE_DIP
    allowed = np.ones((H, W), np.float32)
    ys = np.arange(H, dtype=np.float32)
    for x in range(x0, x1):
        paper = np.nonzero(LUMA[20:120, x] > 150)[0]
        top = 20 + paper[0] if len(paper) else 46
        allowed[:, x] = np.clip((ys - (top + 4)) / 3, 0, 1)
    return allowed


def empty_book(alpha, banner_alphas):
    """The spread without what is on its pages and without the bookmarks."""
    rects = [
        (296, 54, 1246, 252),      # the plan banner (its faded end: by its alpha, below)
        (248, 184, 300, 212),      # the start of its lower bar
        (1290, 54, 2262, 252),     # the knowledge banner
        (176, 248, 640, 1342),     # tasks, their tag and button; meetings
        (640, 995, 1225, 1342),    # the pinned note (not the inkwell and quill)
        (300, 1342, 1062, 1400),   # page number 04 with its lines
        (1290, 232, 2330, 1346),   # decks, notebook, add-a-block, progress
        (1296, 1342, 2208, 1400),  # page number 05 with its lines
    ]
    mask = np.zeros((H, W), np.float32)
    for x0, y0, x1, y1 in rects:
        mask[y0:y1, x0:x1] = 1
    ink = np.array([(1046, 1405), (1046, 1372), (1058, 1322), (1088, 1306), (1142, 1306), (1152, 1324),
                    (1182, 1302), (1212, 1268), (1238, 1258), (1252, 1262), (1248, 1300), (1210, 1352),
                    (1196, 1405)], np.int32)
    keep = np.zeros((H, W), np.uint8)
    cv2.fillPoly(keep, [ink], 1)
    mask[keep == 1] = 0
    for a, (x0, y0) in banner_alphas:
        a = cv2.dilate((a > 0.02).astype(np.uint8), np.ones((7, 7), np.uint8)).astype(np.float32)
        h, w = a.shape
        # the corners' vines reach into the banners' faded ends: they stay on the page
        img = MOCK[y0:y0 + h, x0:x0 + w]
        box = np.zeros((H, W), np.uint8)
        box[y0:y0 + h, x0:x0 + w] = 1
        P = parchment_low(box)[y0:y0 + h, x0:x0 + w]
        darker = P.mean(-1) - img.mean(-1)
        brown = (img[..., 2] - img[..., 0]) - (P[..., 2] - P[..., 0])
        vine = cv2.dilate(((darker > 40) & (brown > -6)).astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool)
        xs = np.arange(w) + x0
        a[vine & ((xs < 340) | (xs > 2200))[None, :]] = 0
        mask[y0:y0 + h, x0:x0 + w] = np.maximum(mask[y0:y0 + h, x0:x0 + w], a)
    fill = parchment_low((mask > 0).astype(np.uint8)) + tiled(GRAIN, H, W)
    soft = cv2.GaussianBlur(mask, (0, 0), 2.0) * under_the_band()
    soft = soft[..., None]
    out = MOCK * (1 - soft) + fill * soft

    # the right side under the bookmarks: the left side mirrored, but rows from further down
    # instead of the loose sheet sticking out there
    column = out[:, 24:137].copy()
    column_a = alpha[:, 24:137].copy()
    column[226:486] = out[540:800, 24:137]
    column_a[226:486] = alpha[540:800, 24:137]
    for y in (226, 486):
        above = out[y - 10, 24:137] if y == 226 else out[790, 24:137]
        below = out[550, 24:137] if y == 226 else out[y + 10, 24:137]
        for i in range(-10, 11):
            t = (i + 10) / 20.0
            column[y + i] = above * (1 - t) + below * t
    x0 = 2534 - 137
    blend = np.clip(np.arange(column.shape[1]) / 6.0, 0, 1)[None, :, None]
    out[:, x0:x0 + column.shape[1]] = out[:, x0:x0 + column.shape[1]] * (1 - blend) + column[:, ::-1] * blend
    alpha = alpha.copy()
    alpha[:, x0:x0 + column.shape[1]] = column_a[:, ::-1]
    alpha[:, x0 + column.shape[1]:] = 0
    # the open bookmark's sparks on the page: specks much brighter than round them, not the gem
    area = out[90:360, 2290:2400]
    luma = area.mean(-1)
    local = cv2.medianBlur(np.clip(luma, 0, 255).astype(np.uint8), 15).astype(np.float32)
    sparks = (((luma - local) > 14) & (luma > 222)).astype(np.uint8)
    cv2.circle(sparks, (2357 - 2290, 100 - 90), 34, 0, -1)
    count, labels, stats, _ = cv2.connectedComponentsWithStats(sparks, 8)
    specks = np.zeros_like(sparks)
    for label in range(1, count):
        if stats[label][4] <= 30:
            specks[labels == label] = 1
    out[90:360, 2290:2400] = cv2.inpaint(np.clip(area, 0, 255).astype(np.uint8),
                                         cv2.dilate(specks, np.ones((5, 5), np.uint8)), 4,
                                         cv2.INPAINT_TELEA).astype(np.float32)
    return no_rule(no_spark(out)), alpha


def spread_and_page(out, alpha):
    ys, xs = np.nonzero(alpha > 0.01)
    bx0, by0, bx1, by1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
    assert (bx0, by0) == BOX, (bx0, by0)
    save('book-spread.webp', out[by0:by1, bx0:bx1], alpha[by0:by1, bx0:bx1])
    report('book-spread', (bx0, by0), (bx1 - bx0, by1 - by0))
    # one page: the outer parts of the two pages, the paper joined softly between them
    l1, r0, blend = 820, 1720, 320
    left, la = out[by0:by1, bx0:l1], alpha[by0:by1, bx0:l1]
    right, ra = out[by0:by1, r0:bx1], alpha[by0:by1, r0:bx1]
    width = left.shape[1] + right.shape[1] - blend
    page = np.zeros((by1 - by0, width, 3), np.float32)
    pa = np.zeros((by1 - by0, width), np.float32)
    start = left.shape[1] - blend
    t = np.linspace(0, 1, blend)[None, :]
    page[:, :left.shape[1]], pa[:, :left.shape[1]] = left, la
    page[:, start:start + blend] = left[:, -blend:] * (1 - t[..., None]) + right[:, :blend] * t[..., None]
    pa[:, start:start + blend] = la[:, -blend:] * (1 - t) + ra[:, :blend] * t
    page[:, start + blend:], pa[:, start + blend:] = right[:, blend:], ra[:, blend:]
    # on a phone the page's sides are stretched: the diamonds on its side lines go (the lines
    # from just above them instead)
    for x0, x1 in [(108, 176), (1092, 1162)]:
        page[652:728, x0:x1] = page[576:652, x0:x1]
    save('book-page.webp', page, pa)
    print(f'book-page: {width} x {by1 - by0}; its right part is the spread from x {r0 + blend - bx0}')


TABS = {  # the bookmarks: a box round each
    'tab-today': (2404, 120, 2496, 320),
    'tab-flashcards': (2420, 326, 2496, 524),
    'tab-tasks': (2420, 530, 2496, 728),
    'tab-notes': (2426, 734, 2500, 936),
    'tab-dates': (2426, 942, 2500, 1144),
    'tab-progress': (2426, 1150, 2500, 1334),
}


def tabs():
    shapes = {}
    for name, (x0, y0, x1, y1) in TABS.items():
        img = MOCK[y0:y1, x0:x1].astype(np.uint8).copy()
        h, w = img.shape[:2]
        mask = np.full((h, w), cv2.GC_PR_BGD, np.uint8)
        mask[4:h - 4, 4:w - 4] = cv2.GC_PR_FGD
        mask[14:h - 14, 18:w - 14] = cv2.GC_FGD
        mask[:, :2] = mask[:, -2:] = mask[:2] = mask[-2:] = cv2.GC_BGD
        cv2.grabCut(img, mask, None, np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_MASK)
        fg = cv2.morphologyEx(((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD)).astype(np.uint8),
                              cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
        count, labels, stats, _ = cv2.connectedComponentsWithStats(fg, 8)
        fg = (labels == 1 + np.argmax(stats[1:, 4])).astype(np.uint8)
        contours, _ = cv2.findContours(fg, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
        fill = np.zeros_like(fg)
        cv2.drawContours(fill, contours, -1, 1, -1)
        shapes[name] = (img.astype(np.float32), cv2.GaussianBlur(fill.astype(np.float32), (0, 0), 0.7), (x0, y0))
    # NOTATKI is as brown as what is behind it, and loses its left part: TERMINY's shape for it
    img, a, (x0, y0) = shapes['tab-dates']
    ys, xs = np.nonzero(a > 0.01)
    shape = a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    top, bottom, left = 744, 928, x0 + xs.min()
    shape = cv2.resize(shape, (shape.shape[1], bottom - top), interpolation=cv2.INTER_LINEAR)
    shapes['tab-notes'] = (MOCK[top:bottom, left:left + shape.shape[1]], shape, (left, top))
    # DZIŚ glows as the open one: its glow toned down, its name kept
    img, a, at = shapes['tab-today']
    lum = img.mean(-1)
    body = np.median(lum[a > 0.9])
    name = np.zeros(lum.shape, np.uint8)
    name[50:150, 22:62] = 1
    name = cv2.dilate((name & (lum > body + 60)).astype(np.uint8), np.ones((5, 5), np.uint8))
    calm = (img - (np.clip(lum - body, 0, None) * 0.6)[..., None] * (1 - name[..., None]))
    calm = calm * np.array([0.95, 0.9, 0.86])[None, None, :]  # BGR: a deeper orange
    shapes['tab-today'] = (np.where(name[..., None] == 1, img, calm), a, at)
    for name, (img, a, (x0, y0)) in shapes.items():
        img, a, (l, t) = trim(img, a, pad=1)
        save(f'{name}.webp', img, a)
        report(name, (x0 + l, y0 + t), (img.shape[1], img.shape[0]))


def pieces():
    # the tag before a section's name: the name goes, the rune medallion and the gemmed end stay
    box = (184, 254, 616, 328)
    img, a, core = cut(box)
    img = erase(img, letters(img, (292 - 184, 272 - 254, 544 - 184, 308 - 254)),
                cv2.erode(core, np.ones((9, 9), np.uint8)))
    img, a, (l, t) = trim(img, a)
    save('tag.webp', img, a)
    report('tag', (box[0] + l, box[1] + t), (img.shape[1], img.shape[0]))

    # the leather button: its words and plus go
    box = (220, 892, 552, 982)
    img, a, core = cut(box)
    img = erase(img, letters(img, (250 - 220, 915 - 892, 520 - 220, 962 - 892)),
                cv2.erode(core, np.ones((9, 9), np.uint8)))
    img, a, (l, t) = trim(img, a)
    save('button.webp', img, a)
    report('button', (box[0] + l, box[1] + t), (img.shape[1], img.shape[0]))

    # a checkbox: its frame; the paper shows through inside
    box = (222, 376, 290, 442)
    img, a, _ = cut(box, fill_holes=False)
    img, a, (l, t) = trim(img, a)
    save('checkbox.webp', img, a)
    report('checkbox', (box[0] + l, box[1] + t), (img.shape[1], img.shape[0]))

    def card_paper(img, inner):
        x0, y0, x1, y1 = inner
        area = np.zeros(img.shape[:2], np.float32)
        area[y0:y1, x0:x1] = 1
        lum = img.mean(-1)
        return push_pull(img, area * (lum > np.percentile(lum[y0:y1, x0:x1], 40)))

    def written(img, inner, paper, threshold=24):
        x0, y0, x1, y1 = inner
        m = np.zeros(img.shape[:2], np.uint8)
        m[y0:y1, x0:x1] = np.sqrt(((img[y0:y1, x0:x1] - paper[y0:y1, x0:x1]) ** 2).sum(-1)) > threshold
        return cv2.dilate(m, np.ones((9, 9), np.uint8))

    def inside(img, inner):
        x0, y0, x1, y1 = inner
        k = np.zeros(img.shape[:2], np.uint8)
        k[y0:y1, x0:x1] = 1
        return k

    # the light card round today's meetings: rounded, a thin border and scrolls; emptied
    x0, y0, x1, y1 = box = (195, 1031, 622, 1288)
    img = MOCK[y0:y1, x0:x1].copy()
    inner = (232 - x0, 1058 - y0, 590 - x0, 1262 - y0)
    img = erase(img, written(img, inner, card_paper(img, inner), 26), inside(img, inner), grain=0.7)
    save('frame-thin.webp', img, rounded(x1 - x0, y1 - y0, 10))
    report('frame-thin', box, (x1 - x0, y1 - y0))

    # the notebook's sheet of paper, with its torn edges and shadow; emptied
    box = (1296, 574, 1746, 1138)
    img, a, _ = cut(box, solid=14, t0=5, t1=22)
    inner = (1322 - 1296, 600 - 574, 1720 - 1296, 1112 - 574)
    img = erase(img, written(img, inner, card_paper(img, inner)), inside(img, inner), grain=0.7)
    img, a, (l, t) = trim(img, a)
    save('card.webp', img, a)
    report('card', (box[0] + l, box[1] + t), (img.shape[1], img.shape[0]))

    # the gold frame with gems round the decks: its inside cleared (no constellation either)
    x0, y0, x1, y1 = box = (1305, 248, 2319, 558)
    img = MOCK[y0:y1, x0:x1].copy()
    inner = (1328 - x0, 270 - y0, 2296 - x0, 536 - y0)
    corners = np.zeros(img.shape[:2], np.uint8)
    for hx0, hy0, hx1, hy1, vx0, vy0, vx1, vy1 in [
            (1305, 248, 1394, 280, 1305, 248, 1338, 332), (2230, 248, 2319, 280, 2286, 248, 2319, 332),
            (1305, 526, 1394, 558, 1305, 474, 1338, 558), (2230, 526, 2319, 558, 2286, 474, 2319, 558)]:
        corners[hy0 - y0:hy1 - y0, hx0 - x0:hx1 - x0] = 1  # each corner piece is an L
        corners[vy0 - y0:vy1 - y0, vx0 - x0:vx1 - x0] = 1
    region = np.zeros(img.shape[:2], np.uint8)
    region[inner[1] + 8:inner[3] - 8, inner[0] + 8:inner[2] - 8] = 1
    region[corners == 1] = 0
    keep = inside(img, inner)
    keep[corners == 1] = 0
    img = erase(img, region, keep, grain=0.7)
    save('frame-gems.webp', img, rounded(x1 - x0, y1 - y0, 2, 0.6))
    report('frame-gems', box, (x1 - x0, y1 - y0))

    # "add a new block": the sky, the plaque, the compass and four gem buttons, all without words
    x0, y0, x1, y1 = box = (1760, 585, 2321, 1141)
    img = MOCK[y0:y1, x0:x1].copy()

    def wipe(img, rect, within, threshold, grow=7):
        rx0, ry0, rx1, ry1 = rect
        wx0, wy0, wx1, wy1 = within
        keep = np.zeros(img.shape[:2], np.uint8)
        keep[wy0 - y0:wy1 - y0, wx0 - x0:wx1 - x0] = 1
        return erase(img, letters(img, (rx0 - x0, ry0 - y0, rx1 - x0, ry1 - y0), threshold=threshold, grow=grow), keep)

    img = wipe(img, (1872, 598, 2202, 636), (1858, 590, 2216, 644), 150)       # the title on the plaque
    img = wipe(img, (1832, 650, 2250, 690), (1800, 644, 2282, 698), 120, 9)    # the question under it
    for bx0, by0, bx1, by1 in [(1805, 947, 2028, 1013), (2055, 947, 2278, 1013),
                               (1805, 1030, 2028, 1095), (2055, 1030, 2278, 1095)]:
        img = wipe(img, (bx0 + 26, by0 + 14, bx1 - 26, by1 - 14), (bx0 + 16, by0 + 10, bx1 - 16, by1 - 10), 135)
    save('panel.webp', img, rounded(x1 - x0, y1 - y0, 4, 0.6))
    report('panel', box, (x1 - x0, y1 - y0))

    # the flourished line round a page number: its left half, a gap, and the same half mirrored
    x0, y0, x1, y1 = box = (322, 1342, 690, 1402)
    img = MOCK[y0:y1, x0:x1]
    P = paper_under(box)
    a = np.clip((np.sqrt(((img - P) ** 2).sum(-1)) - 22) / 30, 0, 1)
    count, labels, stats, _ = cv2.connectedComponentsWithStats((a > 0.3).astype(np.uint8), 8)
    strokes = np.zeros_like(a)
    for label in range(1, count):
        if stats[label][4] > 60:
            strokes[labels == label] = 1
    a = cv2.GaussianBlur(a * cv2.dilate(strokes, np.ones((5, 5), np.uint8)), (0, 0), 0.5)
    half = unmix(img, P, a)
    gap = 64
    h, w = a.shape
    line = np.zeros((h, 2 * w + gap, 3), np.float32)
    la = np.zeros((h, 2 * w + gap), np.float32)
    line[:, :w], la[:, :w] = half, a
    line[:, w + gap:], la[:, w + gap:] = half[:, ::-1], a[:, ::-1]
    line, la, (l, t) = trim(line, la)
    save('page-number.webp', line, la)
    print(f'page-number: {line.shape[1]} x {line.shape[0]}, the gap in the middle')


ICONS = {
    'icon-hourglass': (224, 1058, 282, 1132),
    'icon-pin': (692, 1100, 754, 1164),
    'icon-bulb': (698, 1170, 744, 1230),
    'icon-cards': (1340, 280, 1396, 338),
    'icon-notepad': (1338, 606, 1394, 661),
    'icon-quill': (1648, 598, 1712, 663),
    'icon-chart': (1332, 1178, 1394, 1240),
}


def icons():
    for name, box in ICONS.items():
        img, a, _ = cut(box, t0=14, t1=48, solid=42)
        img, a, (l, t) = trim(img, a)
        save(f'{name}.webp', img, a)
        report(name, (box[0] + l, box[1] + t), (img.shape[1], img.shape[0]))
    # the crystal pin sits on the note's paper, not the page's: cut by its colour (GrabCut)
    x0, y0, x1, y1 = (908, 1000, 996, 1106)
    img = MOCK[y0:y1, x0:x1].astype(np.uint8).copy()
    m = np.full(img.shape[:2], cv2.GC_PR_BGD, np.uint8)
    cv2.fillPoly(m, [np.array([(30, 8), (62, 8), (78, 40), (80, 62), (60, 72), (40, 74), (24, 100), (18, 100),
                               (28, 70), (14, 62), (16, 40)], np.int32)], cv2.GC_PR_FGD)
    cv2.fillPoly(m, [np.array([(38, 18), (58, 18), (66, 40), (56, 56), (42, 56), (32, 40)], np.int32)], cv2.GC_FGD)
    m[:, :1] = m[:, -1:] = m[:1] = cv2.GC_BGD
    cv2.grabCut(img, m, None, np.zeros((1, 65)), np.zeros((1, 65)), 8, cv2.GC_INIT_WITH_MASK)
    fg = ((m == cv2.GC_FGD) | (m == cv2.GC_PR_FGD)).astype(np.uint8)
    count, labels, stats, _ = cv2.connectedComponentsWithStats(fg, 8)
    fg = (labels == 1 + np.argmax(stats[1:, 4])).astype(np.float32)
    img, a, (l, t) = trim(img.astype(np.float32), cv2.GaussianBlur(fg, (0, 0), 0.7))
    save('pin-crystal.webp', img, a)
    report('pin-crystal', (x0 + l, y0 + t), (img.shape[1], img.shape[0]))


def main():
    alpha = silhouette()
    banner_alphas = [banner(name) for name in BANNERS]
    out, alpha = empty_book(alpha, banner_alphas)
    spread_and_page(out, alpha)
    tabs()
    pieces()
    icons()


if __name__ == '__main__':
    main()
