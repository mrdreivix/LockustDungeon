import { hash01, hashRange, loopPhase, TAU, wave } from '../core/math';
import { addGlow, dot, type Ctx, type Point } from '../core/paint';

/** A warm glow: how far it reaches and how bright it is, at the fire's dimmest and on top of that. */
interface FireGlow {
  readonly radius: number;
  readonly alpha: number;
  readonly flicker: number;
}

/** A fireplace painted into a room, measured on its painting. */
export interface Hearth {
  /** The heart of the fire: its light is brightest here. */
  readonly fire: Point;
  /** The light round the fire. */
  readonly glow: FireGlow;
  /** The light on the floor in front of the fireplace, centred this high. */
  readonly floorGlow: FireGlow & { readonly y: number };
  /** The fireplace's opening — straight sides under a round arch — that keeps the sparks inside. */
  readonly opening: {
    readonly left: number;
    readonly right: number;
    readonly archY: number;
    readonly bottom: number;
  };
  /** Sparks: how high they start and fly, how far apart, how big; `seed` makes each room's own. */
  readonly sparks: {
    readonly fromY: number;
    readonly rise: number;
    readonly spread: number;
    readonly size: number;
    readonly seed: number;
  };
}

/** The painted fire comes alive: its light breathes and sparks fly up from the logs. */
export function drawHearthFire(ctx: Ctx, t: number, hearth: Hearth): void {
  const { fire, glow, floorGlow, opening, sparks } = hearth;
  const flicker = 0.5 + 0.3 * wave(t, 3) + 0.2 * wave(t, 7, 1.3);
  const [x, y] = fire;
  addGlow(ctx, x, y, glow.radius, '#FF9A3C', glow.alpha + glow.flicker * flicker);
  addGlow(
    ctx,
    x,
    floorGlow.y,
    floorGlow.radius,
    '#FF8A2A',
    floorGlow.alpha + floorGlow.flicker * flicker,
  );

  const { left, right, archY, bottom } = opening;
  const radius = (right - left) / 2;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(left, bottom);
  ctx.lineTo(left, archY);
  ctx.arc(left + radius, archY, radius, Math.PI, 0);
  ctx.lineTo(right, bottom);
  ctx.closePath();
  ctx.clip();
  for (let i = 0; i < 9; i++) {
    const k = loopPhase(t, 0.7, hash01(i + sparks.seed));
    const sx =
      x +
      hashRange(i + sparks.seed + 10, -sparks.spread, sparks.spread) +
      Math.sin(TAU * k * 2 + i) * 8;
    const color = `rgba(255,${190 + 50 * k},110,${1 - k})`;
    dot(ctx, sx, sparks.fromY - k * sparks.rise, sparks.size * (1 - k) + 0.8, color);
  }
  ctx.restore();
}
