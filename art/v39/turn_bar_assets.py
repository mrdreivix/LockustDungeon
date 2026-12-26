"""The turn bar over the fight, from the player's pictures in docs/golem/tury/.

The player drew the bar (pasek: a big golden "TERAZ" medallion on the left, four rings with
arrows pointing left between them, and a small closed ring at the right end) and six medallions
for the turns: the player's attack (a sword), the turbo blow (a sword in lightning), healing (a
green orb), the volley (a crystal shield), the dark (a crescent moon) and a move nobody knows yet
(a question mark in smoke).

On the screen the turns ride along the bar to the left, so the four rings travel with their
icons. Out of the bar come:

* src/assets/golem/turns-track.webp: the bar with its four rings painted over (each row of a
  ring's disc filled from the bar on its left to the bar on its right, so the middle line and the
  light running along the bar go on through it);
* src/assets/golem/turns-top.webp: the same size, only the TERAZ medallion and the closed ring
  at the end, drawn over the riding icons (an icon slides in under the medallion, a new one comes
  out from under the end ring);
* src/assets/golem/turns-ring.webp: one of the rings, to ride with an icon.

Each medallion gives the painting inside its golden frame, cut round (the bar's rings frame
them): src/assets/golem/turn-attack.webp, turn-turbo, turn-heal, turn-volley, turn-dark,
turn-hidden.

It prints where the medallion's hole, the rings and the end ring are, in pixels of the track
(for golemArt.ts).

Run from the repository root: python3 art/v39/turn_bar_assets.py (Pillow, numpy, OpenCV).
"""
import cv2
import numpy as np
from PIL import Image

SRC = 'docs/golem/tury/'
OUT = 'src/assets/golem/'
TRACK_W = 1200
RING_PX = 160
ICON_PX = 176
# the painting inside a medallion's frame: its middle and radius, as shares of the picture (the
# turbo's frame is the attack's, but its golden swirl hides the edge of its painting)
ICONS = [
    ('tura-atak.webp', 'turn-attack.webp', 'navy'),
    ('tura-turbo.webp', 'turn-turbo.webp', 'tura-atak.webp'),
    ('tura-leczenie.webp', 'turn-heal.webp', 'navy'),
    ('tura-seria.webp', 'turn-volley.webp', 'navy'),
    ('tura-mrok.webp', 'turn-dark.webp', 'navy'),
    ('tura-nieznana.webp', 'turn-hidden.webp', 'navy'),
]
# cut a little inside the frame, so none of its dark edge comes along
ICON_CUT = 0.985


def navy(rgba):
    r, g, b, a = (rgba[..., i].astype(int) for i in range(4))
    return (b > r + 8) & (a > 200)


def inner_circle(rgba):
    """The painting inside the frame: the smallest circle around its largest navy patch."""
    mask = navy(rgba).astype(np.uint8)
    count, labels, stats, _ = cv2.connectedComponentsWithStats(mask, connectivity=8)
    biggest = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    ys, xs = np.nonzero(labels == biggest)
    (cx, cy), radius = cv2.minEnclosingCircle(np.stack([xs, ys], 1).astype(np.float32))
    h, w = mask.shape
    return cx / w, cy / h, radius / w


def holes(rgba):
    """The see-through holes inside the bar: the medallion's (the biggest) and the four rings'."""
    h, w = rgba.shape[:2]
    mask = (rgba[..., 3] < 128).astype(np.uint8)
    count, labels, stats, centers = cv2.connectedComponentsWithStats(mask, connectivity=4)
    found = []
    for i in range(1, count):
        x, y, bw, bh, area = stats[i]
        if x == 0 or y == 0 or x + bw == w or y + bh == h or area < 200:
            continue
        found.append((float(centers[i][0]), float(centers[i][1]), float(np.sqrt(area / np.pi))))
    found.sort(key=lambda hole: -hole[2])
    medallion, rings = found[0], sorted(found[1:5])
    return medallion, rings


def end_ring(rgba, guess):
    """The closed ring at the end: its dark inside is a navy patch walled off by its gold."""
    mask = navy(rgba).astype(np.uint8)
    count, labels, stats, centers = cv2.connectedComponentsWithStats(mask, connectivity=4)
    label = labels[int(guess[1]), int(guess[0])]
    cx, cy = centers[label]
    return float(cx), float(cy), float(np.sqrt(stats[label, cv2.CC_STAT_AREA] / np.pi))


def ring_outer(rgba, ring):
    """How far a ring's gold reaches, along the middle row to the right."""
    cx, cy, r = ring
    row = rgba[int(round(cy))]
    x = int(cx + r)
    while x < rgba.shape[1] and not navy(row[x:x + 1])[0]:
        x += 1
    return x - cx


def paint_over(rgba, cx, cy, radius, rng):
    """Fill a disc row by row, from the bar just left of it to the bar just right of it (its
    see-through too: the bar lets the dungeon show through a little)."""
    out = rgba.astype(np.float32)
    for y in range(int(np.floor(cy - radius)), int(np.ceil(cy + radius)) + 1):
        dy = y - cy
        if abs(dy) > radius:
            continue
        half = np.sqrt(radius * radius - dy * dy)
        left = int(np.floor(cx - half)) - 1
        right = int(np.ceil(cx + half)) + 1
        a = out[y, left - 2:left + 1].mean(axis=0)
        b = out[y, right:right + 3].mean(axis=0)
        t = np.linspace(0, 1, right - left + 1)[1:-1, None]
        out[y, left + 1:right] = a * (1 - t) + b * t
    # a little grain, like the painted bar around it
    noise = rng.normal(0, 1.4, out.shape[:2] + (3,)).astype(np.float32)
    ys, xs = np.mgrid[0:out.shape[0], 0:out.shape[1]]
    inside = ((xs - cx) ** 2 + (ys - cy) ** 2) <= radius * radius
    out[..., :3][inside] += noise[inside]
    return np.clip(out, 0, 255)


def soft_disc(size, cx, cy, radius, feather=1.2):
    ys, xs = np.mgrid[0:size[1], 0:size[0]]
    d = np.sqrt((xs + 0.5 - cx) ** 2 + (ys + 0.5 - cy) ** 2)
    return np.clip((radius - d) / feather + 0.5, 0, 1)


def main():
    rng = np.random.default_rng(7)
    bar = np.asarray(Image.open(SRC + 'pasek.webp').convert('RGBA'))
    medallion, rings = holes(bar)
    spacing = rings[3][0] - rings[2][0]
    end = end_ring(bar, (rings[3][0] + spacing, rings[3][1]))
    outer = ring_outer(bar, rings[0])

    # the bar's box, with a little room
    ys, xs = np.nonzero(bar[..., 3] > 8)
    pad = 4
    x0, y0 = max(0, xs.min() - pad), max(0, ys.min() - pad)
    x1, y1 = min(bar.shape[1], xs.max() + 1 + pad), min(bar.shape[0], ys.max() + 1 + pad)

    # the track: the four rings painted over
    track = bar.astype(np.float32)
    fill = outer + 0.09 * rings[0][2]
    for cx, cy, _ in rings:
        track = paint_over(track, cx, cy, fill, rng)
    track = track.astype(np.uint8)[y0:y1, x0:x1]

    # the top: the medallion (left of its right point) and the end ring with its points
    h, w = bar.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]
    # gold, brown and cream; not the bar's navy body (which is a little see-through)
    gold = (bar[..., 2].astype(int) <= bar[..., 0].astype(int) + 8) & (bar[..., 3] > 8)
    mcx, mcy, mr = medallion
    right_point = mcx + mr
    while right_point < w and not navy(bar[int(mcy), int(right_point):int(right_point) + 1])[0]:
        right_point += 1
    near = np.hypot(xx - mcx, yy - mcy)
    top_mask = (xx <= right_point + 1) & (near < 2.4 * mr) & gold
    ecx, ecy, er = end
    from_end = np.hypot(xx - ecx, yy - ecy)
    top_mask |= from_end <= er * 1.36
    top_mask |= (from_end <= er * 1.9) & gold
    top_alpha = cv2.GaussianBlur(top_mask.astype(np.float32), (0, 0), 0.6) * bar[..., 3]
    top = np.dstack([bar[..., :3], top_alpha.clip(0, 255)]).astype(np.uint8)[y0:y1, x0:x1]

    scale = TRACK_W / (x1 - x0)
    size = (TRACK_W, round((y1 - y0) * scale))
    Image.fromarray(track).resize(size, Image.LANCZOS).save(
        OUT + 'turns-track.webp', quality=88, alpha_quality=100, method=6)
    Image.fromarray(top).resize(size, Image.LANCZOS).save(
        OUT + 'turns-top.webp', quality=90, alpha_quality=100, method=6)

    # a ring to ride with an icon: the first ring, its hole see-through, the bar around it gone
    cx, cy, r = rings[0]
    box = outer + 3
    sx0, sy0 = int(round(cx - box)), int(round(cy - box))
    side = int(round(2 * box))
    piece = bar[sy0:sy0 + side, sx0:sx0 + side].copy()
    keep = soft_disc((side, side), cx - sx0, cy - sy0, outer + 0.6, feather=1.0)
    piece[..., 3] = (piece[..., 3] * keep).astype(np.uint8)
    Image.fromarray(piece).resize((RING_PX, RING_PX), Image.LANCZOS).save(
        OUT + 'turns-ring.webp', quality=90, alpha_quality=100, method=6)

    def at(x, y):
        return f'x {(x - x0) * scale:.1f}, y {(y - y0) * scale:.1f}'

    print(f'track: {size[0]} x {size[1]}')
    print('now (the medallion\'s hole):', at(mcx, mcy), f'r {mr * scale:.1f}')
    for i, (rx, ry, rr) in enumerate(rings):
        print(f'ring {i + 1}:', at(rx, ry), f'r {rr * scale:.1f}')
    print('end ring:', at(ecx, ecy), f'r {er * scale:.1f}')
    print(f'ring picture: its hole is {rings[0][2] / box:.4f} of its half side')

    for source, out, frame in ICONS:
        image = Image.open(SRC + source).convert('RGBA')
        reference = image if frame == 'navy' else Image.open(SRC + frame).convert('RGBA')
        fx, fy, fr = inner_circle(np.asarray(reference))
        w = image.width
        cx, cy, r = fx * w, fy * w, fr * w * ICON_CUT
        disc = image.crop((round(cx - r), round(cy - r), round(cx + r), round(cy + r)))
        disc = disc.resize((ICON_PX, ICON_PX), Image.LANCZOS)
        pixels = np.asarray(disc).copy()
        mask = soft_disc((ICON_PX, ICON_PX), ICON_PX / 2, ICON_PX / 2, ICON_PX / 2 - 0.5)
        pixels[..., 3] = (pixels[..., 3] * mask).astype(np.uint8)
        Image.fromarray(pixels).save(OUT + out, quality=88, alpha_quality=100, method=6)
        print(f'{out}: middle {fx:.3f}, {fy:.3f}, radius {fr:.3f} of the picture')


if __name__ == '__main__':
    main()
