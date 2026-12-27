"""What stands in front of the crate in Schowek kwatermistrza: the plank leaning on the crates on
the left and the two boards on the floor, cut from the room's own picture to be drawn over our
crate, so the plank covers the crate's corner as it covered the player's chest.

From src/assets/quartermaster/room.webp (made by art/v44/quartermaster_assets.py), so the cut
pixels are the very ones of the room: each board is marked along its middle line (BOARDS, measured
by eye), and GrabCut finds its edges from there.

* src/assets/quartermaster/front-planks.webp: the boards on a transparent ground (lossless, so
  where nothing stands behind them they match the room exactly);
* it prints the piece's box, shares of the room (for sceneArt.ts).

Run from the repository root: python3 art/v46/quartermaster_front.py (OpenCV, Pillow, numpy).
"""
import cv2
import numpy as np
from PIL import Image

ROOM = 'src/assets/quartermaster/room.webp'
OUT = 'src/assets/quartermaster/front-planks.webp'
# each board: its middle line from end to end (the room's pixels) and half its width
BOARDS = [
    ((144, 952), (198, 1128), 19),  # leaning on the crates
    ((178, 1142), (334, 1072), 13),  # on the floor, on top
    ((214, 1089), (354, 1131), 11),  # on the floor, under it
]
AREA = (90, 920, 380, 1152)  # where to look, around them


def band(start, end, half):
    """The four corners of a strip along a line, `half` to each side."""
    start, end = np.array(start, float), np.array(end, float)
    along = (end - start) / np.linalg.norm(end - start)
    side = np.array([-along[1], along[0]]) * half
    return np.array([start + side, end + side, end - side, start - side])


def main():
    room = np.array(Image.open(ROOM).convert('RGB'))
    x0, y0, x1, y1 = AREA
    area = np.ascontiguousarray(room[y0:y1, x0:x1, ::-1])  # OpenCV wants BGR
    marks = np.full(area.shape[:2], cv2.GC_BGD, np.uint8)
    maybe = np.zeros(area.shape[:2], np.uint8)
    sure = np.zeros(area.shape[:2], np.uint8)
    for start, end, half in BOARDS:
        offset = np.array([x0, y0], float)
        cv2.fillPoly(maybe, [np.round(band(start, end, half + 7) - offset).astype(np.int32)], 1)
        cv2.fillPoly(sure, [np.round(band(start, end, max(3, half - 7)) - offset).astype(np.int32)], 1)
    marks[maybe == 1] = cv2.GC_PR_FGD
    marks[(cv2.dilate(maybe, np.ones((9, 9), np.uint8)) == 1) & (maybe == 0)] = cv2.GC_PR_BGD
    marks[sure == 1] = cv2.GC_FGD
    cv2.grabCut(area, marks, None, np.zeros((1, 65)), np.zeros((1, 65)), 8, cv2.GC_INIT_WITH_MASK)
    boards = ((marks == cv2.GC_FGD) | (marks == cv2.GC_PR_FGD)).astype(np.uint8)
    boards = cv2.morphologyEx(boards, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    boards = cv2.morphologyEx(boards, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    count, labels, stats, _ = cv2.connectedComponentsWithStats(boards, connectivity=8)
    keep = np.zeros_like(boards)
    for label in range(1, count):
        if stats[label][4] > 400:  # the boards, not crumbs
            keep[labels == label] = 1
    # soft edges, a pixel wide
    alpha = np.clip(cv2.GaussianBlur(keep.astype(np.float32), (0, 0), 0.7) * 255, 0, 255)
    ys, xs = np.nonzero(alpha > 0)
    top, bottom, left, right = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    piece = np.zeros((bottom - top, right - left, 4), np.uint8)
    piece[..., :3] = room[y0 + top:y0 + bottom, x0 + left:x0 + right]
    piece[..., 3] = alpha[top:bottom, left:right].astype(np.uint8)
    Image.fromarray(piece).save(OUT, lossless=True, method=6)
    W, H = room.shape[1], room.shape[0]
    print(f'front-planks.webp: {right - left} x {bottom - top}: '
          f'{{ left: {(x0 + left) / W:.4f}, top: {(y0 + top) / H:.4f}, '
          f'w: {(right - left) / W:.4f}, h: {(bottom - top) / H:.4f} }}')


if __name__ == '__main__':
    main()
