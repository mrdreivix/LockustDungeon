/**
 * SVG path data for a star round (cx, cy) with `points` tips: `outer` is the distance to the
 * tips, `inner` to the notches between them. The first tip points straight up.
 */
export function starPath(cx: number, cy: number, outer: number, inner: number, points = 5): string {
  return (
    Array.from({ length: points * 2 }, (_, i) => {
      const angle = -Math.PI / 2 + (i * Math.PI) / points;
      const r = i % 2 === 0 ? outer : inner;
      const x = cx + r * Math.cos(angle);
      const y = cy + r * Math.sin(angle);
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`;
    }).join('') + 'Z'
  );
}
