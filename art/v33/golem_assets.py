"""Mszysty Strażnik: cut the player's mock-up layers (docs/golem/) into the clicker's pieces.

The player's design is five layers of one 1512 x 2688 screen: the dungeon (tlo.jpg, with the
app's HUD and an empty panel painted in), the monster, the life and shield bars with the weak
point's crosshair, the bottom panel (title, combo, three spells, the lantern's power) and a sheet
of effects. Everything here makes those layers usable in a live game:

* the dungeon loses the painted HUD (inpainted, then faded into a dark vault) and the panel;
* the bars, the lantern bar and the combo badge lose their numbers and fills, which the game
  draws itself; the lantern is cut off its bar; the fill of the lantern becomes a seamless tile;
* the effects split into sprites: the spark with its trail, a clean burst, ice shards, stone
  chips, mushroom bits, the elixir splash, the "TARCZA ZŁAMANA!" banner and a twinkle;
* the monster gets a cyan glow for its shield, a coarse map for hit tests and its runes' places.

Run from the repository root: python3 art/v33/golem_assets.py (OpenCV with xphoto, Pillow).
It writes src/assets/golem/ and prints the measurements that golemArt.ts uses.
"""
import json
import os

import cv2
import numpy as np
from PIL import Image

SRC = 'docs/golem/'
OUT = 'src/assets/golem/'
os.makedirs(OUT, exist_ok=True)
meta = {}


def save(arr, name, quality=90, lossless=False):
    Image.fromarray(arr).save(OUT + name, quality=quality, method=6, lossless=lossless)


def load(name):
    return np.array(Image.open(SRC + name).convert('RGBA'))


def lum(px):
    px = px.astype(np.float32)
    return 0.3 * px[..., 0] + 0.59 * px[..., 1] + 0.11 * px[..., 2]


# ---- the dungeon ------------------------------------------------------------------------------
def dungeon():
    src = cv2.imread(SRC + 'tlo.jpg')  # 1449 x 2576, the player's screen
    panel_top = 1764  # the first cream row of the painted panel
    top = src[:340].copy()
    hole = np.zeros(top.shape[:2], np.uint8)

    def rrect(x0, y0, x1, y1, r, pad=9):
        x0 -= pad; y0 -= pad; x1 += pad; y1 += pad; r += pad
        cv2.rectangle(hole, (x0 + r, y0), (x1 - r, y1), 255, -1)
        cv2.rectangle(hole, (x0, y0 + r), (x1, y1 - r), 255, -1)
        for cx, cy in ((x0 + r, y0 + r), (x1 - r, y0 + r), (x0 + r, y1 - r), (x1 - r, y1 - r)):
            cv2.circle(hole, (cx, cy), r, 255, -1)

    for box in [(44, 44, 176, 176, 66), (193, 47, 466, 175, 64), (36, 193, 166, 258, 32),
                (815, 52, 1044, 166, 57), (1061, 52, 1268, 166, 57), (1286, 50, 1406, 170, 60)]:
        rrect(*box)  # level ring, home, DEV, stars, keys, music
    fixed = top.copy()
    cv2.xphoto.inpaint(top, (hole == 0).astype(np.uint8) * 255, fixed, cv2.xphoto.INPAINT_FSR_BEST)
    full = src.copy()
    full[:340] = fixed
    full = full[:panel_top - 2].astype(np.float32)
    h = full.shape[0]
    dark = np.array([34, 23, 22], np.float32)  # BGR of #161722, the vault above
    t = np.clip(1 - np.arange(h, dtype=np.float32) / 380.0, 0, 1)
    w = (t ** 1.6)[:, None, None] * 0.97
    full = full * (1 - w) + dark * w
    out = np.clip(full, 0, 255).astype(np.uint8)
    out = cv2.resize(out, (1200, round(1200 * h / 1449)), interpolation=cv2.INTER_AREA)
    Image.fromarray(cv2.cvtColor(out, cv2.COLOR_BGR2RGB)).save(OUT + 'dungeon.webp', quality=80, method=6)
    meta['dungeon'] = dict(w=out.shape[1], h=out.shape[0])


# ---- the monster ------------------------------------------------------------------------------
def monster():
    im = load('potwor.webp')
    a = im[..., 3]
    rows = np.nonzero((a > 8).any(1))[0]; cols = np.nonzero((a > 8).any(0))[0]
    solid = np.nonzero((a > 200).any(1))[0]
    pad = 16
    x0, y0, x1, y1 = cols.min() - pad, rows.min() - pad, cols.max() + pad, solid.max() + 4
    crop = im[y0:y1 + 1, x0:x1 + 1]
    outw = 1000
    outh = round(crop.shape[0] * outw / crop.shape[1])
    Image.fromarray(crop).resize((outw, outh), Image.LANCZOS).save(OUT + 'golem.webp', quality=86, method=6)

    # runes: glowing cyan, the mushrooms and spores on the shoulder left out
    r, g, b = [crop[..., i].astype(int) for i in range(3)]
    cy = ((b > 200) & (g > 170) & (r < 150) & (crop[..., 3] > 200)).astype(np.uint8)
    cy = cv2.morphologyEx(cy, cv2.MORPH_CLOSE, np.ones((15, 15), np.uint8))
    n, lab, st, ce = cv2.connectedComponentsWithStats(cy, 8)
    found = [(ce[i][0] / crop.shape[1], ce[i][1] / crop.shape[0], int(st[i][4])) for i in range(1, n)
             if st[i][4] >= 250]
    meta['runes_found'] = [[round(x, 4), round(y, 4), ar] for x, y, ar in found]

    # shield glow: the silhouette, dilated and blurred, in cyan, at a quarter of the size
    q = 0.25
    alpha = cv2.resize(crop[..., 3], None, fx=q, fy=q, interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    gp = 24
    alpha = cv2.copyMakeBorder(alpha, gp, gp, gp, gp, cv2.BORDER_CONSTANT, value=0)
    dil = cv2.dilate(alpha, np.ones((5, 5), np.uint8))
    glow = np.clip(cv2.GaussianBlur(dil, (0, 0), 6) * 0.9 + cv2.GaussianBlur(dil, (0, 0), 2.2) * 0.6, 0, 1)
    rgba = np.zeros(glow.shape + (4,), np.uint8)
    rgba[..., 0], rgba[..., 1], rgba[..., 2] = 96, 228, 255
    rgba[..., 3] = (glow * 255).astype(np.uint8)
    save(rgba, 'golem-glow.webp', quality=85)

    # a coarse map of where the monster is solid, for hit tests (one cell more around it)
    gw, gh = 30, round(30 * outh / outw)
    small = cv2.resize(crop[..., 3], (gw, gh), interpolation=cv2.INTER_AREA)
    solid_map = (small > 90).astype(np.uint8)
    solid_map = cv2.dilate(solid_map, np.ones((3, 3), np.uint8))
    meta['golem'] = dict(w=outw, h=outh, glowPad=[gp / rgba.shape[1], gp / rgba.shape[0]],
                         hitMap=[''.join('#' if v else '.' for v in row) for row in solid_map])


# ---- bars, crosshair, buttons, combo badge, lantern -----------------------------------------
def empty_bar(img, box, track_x, cap_from):
    """The bar with an empty track: its right end kept, the middle one track column and the left
    end the right one mirrored (the frame is symmetric)."""
    x0, y0, x1, y1 = box
    crop = img[y0:y1 + 1, x0:x1 + 1].copy()
    w = crop.shape[1]
    cap = crop[:, cap_from - x0:]
    capw = cap.shape[1]
    out = np.zeros_like(crop)
    out[:, w - capw:] = cap
    out[:, :capw] = cap[:, ::-1]
    col = crop[:, track_x - x0:track_x - x0 + 1]
    out[:, capw:w - capw] = np.repeat(col, w - 2 * capw, axis=1)
    return out


def track_run(crop, tol=30):
    """The run of track-coloured pixels across the middle of a bar."""
    h, w = crop.shape[:2]
    cy, cx = h // 2, w // 2
    ref = crop[cy, cx, :3].astype(int)
    row = np.abs(crop[cy, :, :3].astype(int) - ref).sum(-1) < tol
    x0 = cx
    while x0 > 0 and row[x0 - 1]:
        x0 -= 1
    x1 = cx
    while x1 < w - 1 and row[x1 + 1]:
        x1 += 1
    return int(x0), int(x1)


def ui():
    bars = load('paski-i-celownik.webp')
    panel = load('panel.webp')

    for name, box, track_x, fill_x in [('hp', (497, 521, 1018, 601), 950, 560),
                                       ('shield', (497, 608, 1018, 648), 950, 600)]:
        x0, y0, x1, y1 = box
        a = bars[y0:y1 + 1, x0:x1 + 1, 3]
        cols = np.nonzero((a > 20).any(0))[0]; rows = np.nonzero((a > 20).any(1))[0]
        x0, y0, x1, y1 = x0 + cols.min(), y0 + rows.min(), x0 + cols.max(), y0 + rows.max()
        e = empty_bar(bars, (x0, y0, x1, y1), track_x, track_x + 20)
        ix0, ix1 = track_run(e)
        colpx = bars[y0:y1 + 1, fill_x].astype(int)
        if name == 'hp':
            isfill = (colpx[:, 0] > colpx[:, 1] + 70) & (colpx[:, 3] > 250)
        else:
            isfill = (colpx[:, 2] > colpx[:, 0] + 70) & (colpx[:, 3] > 250)
        frows = np.nonzero(isfill)[0]
        iy0, iy1 = int(frows.min()), int(frows.max())
        save(e, f'{name}-bar.webp', lossless=True)
        fill = bars[y0 + iy0:y0 + iy1 + 1, fill_x:fill_x + 1].copy()
        fill[..., 3] = 255
        Image.fromarray(fill).save(OUT + f'{name}-fill.png')
        meta[name] = dict(w=e.shape[1], h=e.shape[0], inner=[ix0, iy0, ix1, iy1])

    a = bars[880:1140, 680:935, 3]
    cols = np.nonzero((a > 4).any(0))[0]; rows = np.nonzero((a > 4).any(1))[0]
    cross = bars[880 + rows.min() - 4:880 + rows.max() + 5, 680 + cols.min() - 4:680 + cols.max() + 5]
    save(cross, 'crosshair.webp', quality=92)
    meta['crosshair'] = dict(w=cross.shape[1], h=cross.shape[0])

    for name, (x, y, w, h) in [('spark', (46, 2115, 465, 327)), ('elixir', (522, 2114, 465, 327)),
                               ('frost', (999, 2114, 466, 327))]:
        b = panel[y:y + h, x:x + w]
        cols = np.nonzero((b[..., 3] > 4).any(0))[0]; rows = np.nonzero((b[..., 3] > 4).any(1))[0]
        b = b[rows.min():rows.max() + 1, cols.min():cols.max() + 1]
        pil = Image.fromarray(b)
        pil = pil.resize((360, round(360 * pil.height / pil.width)), Image.LANCZOS)
        pil.save(OUT + f'skill-{name}.webp', quality=90, method=6)
        meta['skill-' + name] = dict(w=pil.width, h=pil.height)

    # the combo badge without its text (the flame stays)
    bx0, by0 = 1086, 1884
    badge = panel[by0:1991, bx0:1459].copy()
    cols = np.nonzero((badge[..., 3] > 4).any(0))[0]; rows = np.nonzero((badge[..., 3] > 4).any(1))[0]
    badge = badge[rows.min():rows.max() + 1, cols.min():cols.max() + 1].copy()
    ox, oy = bx0 + cols.min(), by0 + rows.min()
    rgb = np.ascontiguousarray(badge[..., :3])
    mask = np.zeros(rgb.shape[:2], np.uint8)
    tx0, tx1, ty0, ty1 = 1186 - ox, 1419 - ox, 1899 - oy, 1963 - oy
    mask[ty0:ty1, tx0:tx1] = (lum(rgb)[ty0:ty1, tx0:tx1] < 196).astype(np.uint8) * 255
    mask = cv2.dilate(mask, np.ones((5, 5), np.uint8))
    fixed = cv2.inpaint(cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR), mask, 6, cv2.INPAINT_TELEA)
    badge[..., :3] = cv2.cvtColor(fixed, cv2.COLOR_BGR2RGB)
    save(badge, 'combo-badge.webp', quality=92)
    meta['combo'] = dict(w=badge.shape[1], h=badge.shape[0], text=[tx0, ty0, tx1, ty1])

    # the lantern's bar, empty
    ly0, ly1 = 2446, 2672
    strip = panel[ly0:ly1 + 1]
    a = strip[..., 3]
    frows = np.nonzero(a[:, 1300] > 128)[0]
    fy0, fy1 = int(frows.min()), int(frows.max())
    rcols = np.nonzero(a[(fy0 + fy1) // 2] > 128)[0]
    pad = 6
    box = (int(rcols.min()) - pad, ly0 + fy0 - pad, int(rcols.max()) + pad, ly0 + fy1 + pad)
    e = empty_bar(panel, box, 1250, 1290)
    lix0, lix1 = track_run(e)
    gcol = panel[box[1]:box[3] + 1, 300].astype(int)
    rows_i = np.arange(len(gcol))
    gold = (gcol[:, 0] > 190) & (gcol[:, 1] > 120) & (gcol[:, 3] > 250) & (rows_i >= 23) & (rows_i <= e.shape[0] - 25)
    grows = np.nonzero(gold)[0]
    liy0, liy1 = int(grows.min()), int(grows.max())
    save(e, 'lantern-bar.webp', quality=92)

    # its golden fill as a seamless tile: a clean stretch before the text, and its mirror
    blk = panel[box[1] + liy0:box[1] + liy1 + 1, 196:507].copy()
    tile = np.concatenate([blk, blk[:, ::-1]], axis=1)
    tile[..., 3] = 255
    save(tile, 'lantern-fill.webp', quality=88)

    # the lantern on its own: what a flood from the edges does not reach across its dark outline
    lx0, lx1 = 60, 260
    sy0 = box[1] - 30
    sub = panel[sy0:box[3] + 30, lx0:lx1].copy()
    h, w = sub.shape[:2]
    outline = (lum(sub[..., :3]) < 95) & (sub[..., 3] > 200)
    fillimg = ((~outline).astype(np.uint8)) * 255
    ff = np.zeros((h + 2, w + 2), np.uint8)
    for (sx, sy) in [(0, y) for y in range(h)] + [(w - 1, y) for y in range(h)] + \
                    [(x, 0) for x in range(w)] + [(x, h - 1) for x in range(w)]:
        if fillimg[sy, sx] == 255:
            cv2.floodFill(fillimg, ff, (sx, sy), 128)
    lantern_mask = (fillimg != 128).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(lantern_mask, 8)
    lantern_mask = (lab == 1 + int(np.argmax(st[1:, 4]))).astype(np.uint8)
    lantern_mask = cv2.morphologyEx(lantern_mask, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    soft = cv2.GaussianBlur(lantern_mask.astype(np.float32), (0, 0), 0.7)
    soft = np.maximum(soft, lantern_mask.astype(np.float32))
    # its glow stays where the bar is not
    bar_alpha = np.zeros((h, w), np.float32)
    ey, ex = box[1] - sy0, box[0] - lx0
    bh, bw = e.shape[:2]
    ys0, ys1 = max(0, ey), min(h, ey + bh)
    xs0, xs1 = max(0, ex), min(w, ex + bw)
    bar_alpha[ys0:ys1, xs0:xs1] = e[ys0 - ey:ys1 - ey, xs0 - ex:xs1 - ex, 3] / 255
    sa = sub[..., 3] / 255
    alpha = np.where(soft > 0, soft * sa, (1 - bar_alpha) * sa)
    lantern = sub.copy()
    lantern[..., 3] = np.clip(alpha * 255, 0, 255).astype(np.uint8)
    cols = np.nonzero((lantern[..., 3] > 6).any(0))[0]; rows = np.nonzero((lantern[..., 3] > 6).any(1))[0]
    lantern = lantern[rows.min():rows.max() + 1, cols.min():cols.max() + 1]
    save(lantern, 'lantern.webp', quality=92)
    meta['lantern'] = dict(
        bar=dict(w=bw, h=bh, inner=[lix0, liy0, lix1, liy1]),
        icon=dict(w=lantern.shape[1], h=lantern.shape[0],
                  x=int(lx0 + cols.min() - box[0]), y=int(sy0 + rows.min() - box[1])),
        tile=dict(w=tile.shape[1], h=tile.shape[0]),
    )


# ---- effects ----------------------------------------------------------------------------------
def effects():
    fx = load('efekty.webp')
    rgb = fx[..., :3].astype(np.float32)
    alpha = fx[..., 3].astype(np.float32)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    L = lum(rgb)
    warm = ((r - b > 45) | (L > 215)) & (alpha > 3)
    core = (alpha > 128).astype(np.uint8)
    n, lab, st, ce = cv2.connectedComponentsWithStats(core, 8)

    text_boxes = [(1040, 660, 1300, 900), (390, 760, 570, 905)]  # "-48 KRYT!", "-14": drawn live
    banner_box = (982, 1232, 1421, 1470)
    mush_box = (950, 785, 1056, 895)
    slime_box = (560, 745, 738, 985)
    spark_box = (470, 780, 1095, 1505)

    def inside(c, bx):
        return bx[0] <= c[0] <= bx[2] and bx[1] <= c[1] <= bx[3]

    def kind(i):
        m = lab == i
        mr, mg, mb = r[m].mean(), g[m].mean(), b[m].mean()
        if mg > mr + 25 and mg > mb + 25:
            return 'green'
        if mb > mr + 18:
            return 'cold'
        if mr > 150 and mr - mb > 50:
            return 'warm'
        return 'gray' if max(mr, mg, mb) - min(mr, mg, mb) < 40 else 'other'

    groups = {}
    for i in range(1, n):
        if st[i][4] < 12:
            continue
        c, k = ce[i], kind(i)
        if any(inside(c, t) for t in text_boxes):
            grp = 'text'
        elif inside(c, banner_box):
            grp = 'banner'
        elif inside(c, mush_box) and k == 'cold':
            grp = 'mush'
        elif inside(c, slime_box) and k in ('green', 'gray', 'cold', 'other') and not (
                k == 'cold' and (c[0] > 728 or c[1] > 935)):
            grp = 'slime'
        elif k == 'warm' and inside(c, spark_box):
            grp = 'spark'
        elif k == 'cold':
            grp = 'shard'
        elif k == 'gray':
            grp = 'chip'
        else:
            grp = 'misc'
        groups.setdefault(grp, []).append(i)

    cores = (lab > 0).astype(np.uint8)
    dist, nearest = cv2.distanceTransformWithLabels(1 - cores, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    ys, xs = np.nonzero(cores)
    pix_to_comp = np.zeros(nearest.max() + 1, np.int32)
    pix_to_comp[nearest[ys, xs]] = lab[ys, xs]
    owner = pix_to_comp[nearest]
    group_of = np.array([''] * n, dtype=object)
    for k, v in groups.items():
        group_of[v] = k
    owner_group = group_of[owner]

    def cut(mask, name, pad=4, quality=90, holes=None, soft=0):
        if soft:
            m = np.clip(cv2.GaussianBlur(mask.astype(np.float32), (0, 0), soft) * 1.8, 0, 1)
            m = np.where(mask & (fx[..., 3] > 160), 1.0, m)
            a = (fx[..., 3] * m).astype(np.uint8)
        else:
            a = np.where(mask, fx[..., 3], 0).astype(np.uint8)
        out = fx.copy()
        out[..., 3] = a
        if holes is not None:
            hole = holes.astype(np.uint8) * 255
            out[..., :3] = cv2.inpaint(np.ascontiguousarray(out[..., :3]), hole, 9, cv2.INPAINT_TELEA)
            aa = cv2.inpaint(np.ascontiguousarray(out[..., 3]), hole, 9, cv2.INPAINT_TELEA)
            out[..., 3] = np.where(hole > 0, aa, out[..., 3])
        yy, xx = np.nonzero(out[..., 3] > 4)
        x0, y0 = max(0, xx.min() - pad), max(0, yy.min() - pad)
        crop = out[y0:yy.max() + pad + 1, x0:xx.max() + pad + 1]
        Image.fromarray(crop).save(OUT + name + '.webp', quality=quality, method=6)
        return x0, y0, crop

    # the spark: trail and burst; warm glow kept, foreign bits cut out and painted over
    spark_cores = np.isin(lab, groups['spark'])
    near = cv2.dilate(spark_cores.astype(np.uint8), np.ones((3, 3), np.uint8), iterations=60) > 0
    in_box = np.zeros_like(spark_cores)
    in_box[spark_box[1]:spark_box[3], spark_box[0]:spark_box[2]] = True
    cold_px = (b > r + 8) & (alpha > 3)
    foreign = np.isin(owner_group, ['shard', 'chip', 'mush', 'slime', 'misc', 'text'])
    others = in_box & near & foreign & (dist <= 18)
    others = (cv2.dilate(others.astype(np.uint8), np.ones((7, 7), np.uint8)) > 0) & in_box & near
    spark_mask = in_box & near & (warm | (owner_group == 'spark')) & ~cold_px & ~others
    sx0, sy0, spark = cut(spark_mask, 'fx-spark', holes=others, soft=10)
    bright = ((L > 248) & (alpha > 230) & spark_cores).astype(np.uint8)
    bn, bl, bst, bce = cv2.connectedComponentsWithStats(bright, 8)
    cx, cy = bce[1 + int(np.argmax(bst[1:, 4]))]
    main = lab == max(groups['spark'], key=lambda i: st[i][4])
    my, mx = np.nonzero(main)
    far = int(np.argmax((mx - cx) ** 2 + (my - cy) ** 2))
    tx, ty = mx[far], my[far]
    meta['spark'] = dict(w=spark.shape[1], h=spark.shape[0], head=[round(float(cx - sx0), 1), round(float(cy - sy0), 1)],
                         tail=[float(tx - sx0), float(ty - sy0)])

    # a clean burst: the half away from the trail, and the same half turned round
    R = 230
    cxi, cyi = int(round(cx)), int(round(cy))
    sp = fx.copy()
    m = np.clip(cv2.GaussianBlur(spark_mask.astype(np.float32), (0, 0), 10) * 1.8, 0, 1)
    m = np.where(spark_mask & (fx[..., 3] > 160), 1.0, m)
    sp[..., 3] = (fx[..., 3] * m).astype(np.uint8)
    patch = sp[cyi - R:cyi + R + 1, cxi - R:cxi + R + 1].astype(np.float32)
    yy, xx = np.mgrid[-R:R + 1, -R:R + 1].astype(np.float32)
    d = np.array([tx - cx, ty - cy], np.float32)
    d /= np.linalg.norm(d)
    keep = np.clip(0.5 - (xx * d[0] + yy * d[1]) / 40, 0, 1)
    acc = patch * keep[..., None] + patch[::-1, ::-1] * (1 - keep[..., None])
    acc[..., 3] *= np.clip((R - np.sqrt(xx ** 2 + yy ** 2)) / 30, 0, 1)
    burst = np.clip(acc, 0, 255).astype(np.uint8)
    save(burst, 'fx-burst.webp')
    meta['burst'] = dict(w=burst.shape[1], h=burst.shape[0])

    def sprites(name, ids, reach, min_area):
        out = []
        for i in ids:
            if st[i][4] < min_area:
                continue
            mm = (owner == i) & (dist <= reach) & ~((r - b > 45) & (L > 120))
            _, _, crop = cut(mm, f'{name}-{len(out)}', pad=3)
            out.append(dict(w=crop.shape[1], h=crop.shape[0]))
        meta[name] = out

    sprites('fx-shard', sorted(groups['shard'], key=lambda i: -st[i][4]), 14, 300)
    sprites('fx-chip', sorted(groups['chip'], key=lambda i: -st[i][4]), 6, 120)
    sprites('fx-mush', sorted(groups.get('mush', []), key=lambda i: -st[i][4]), 12, 300)

    sm = np.isin(owner, groups['slime']) & (dist <= 16)
    bx = np.zeros_like(sm)
    bx[slime_box[1]:slime_box[3], slime_box[0]:slime_box[2]] = True
    _, _, slime = cut(sm & bx, 'fx-slime', pad=3)
    meta['slime'] = dict(w=slime.shape[1], h=slime.shape[0])

    bm = np.zeros_like(sm)
    bm[banner_box[1]:banner_box[3], banner_box[0]:banner_box[2]] = True
    bm &= (owner_group == 'banner') | ((alpha < 128) & ~np.isin(owner_group, ['shard', 'chip', 'spark', 'misc']))
    _, _, banner = cut(bm, 'fx-banner', pad=4, quality=92)
    meta['banner'] = dict(w=banner.shape[1], h=banner.shape[0])

    tw = [i for i in range(1, n) if inside(ce[i], (1225, 620, 1300, 705))]
    _, _, twk = cut(np.isin(owner, tw) & (dist <= 14), 'fx-twinkle', pad=3)
    meta['twinkle'] = dict(w=twk.shape[1], h=twk.shape[0])


if __name__ == '__main__':
    dungeon()
    monster()
    ui()
    effects()
    print(json.dumps(meta, indent=1, default=float))
