import { wave } from '../core/math';
import {
  addGlow,
  capsule,
  circle,
  dot,
  ellipse,
  fill,
  OUTLINE,
  roundRect,
  sparkle,
  stroke,
  type Ctx,
  type Point,
} from '../core/paint';

/*
 * Weapons and shields from the armory, drawn in a creature's paws. Each is drawn around its
 * grip, in the creature's units, so it scales and turns with the paw holding it. Armour and
 * charms are part of the creature drawing itself.
 */

export type WeaponKind = 'woodenSword' | 'dagger' | 'steelSword' | 'magicStaff' | 'knightSword';
export type ShieldKind = 'woodenShield' | 'crestShield' | 'crystalShield';

interface SwordLook {
  readonly length: number;
  readonly width: number;
  /** Lit edge and shaded edge of the blade. */
  readonly blade: readonly [string, string];
  readonly guard: string;
  readonly guardWidth: number;
  readonly grip: string;
  readonly pommel: string;
  /** Lines along the blade: grain for wood, a fuller for steel. */
  readonly grain: string;
}

const SWORDS: Readonly<Record<Exclude<WeaponKind, 'magicStaff'>, SwordLook>> = {
  woodenSword: {
    length: 92,
    width: 14,
    blade: ['#F0C48C', '#B97A45'],
    guard: '#8A5530',
    guardWidth: 34,
    grip: '#6B3F22',
    pommel: '#8A5530',
    grain: 'rgba(110,60,25,0.45)',
  },
  dagger: {
    length: 56,
    width: 12,
    blade: ['#FFFFFF', '#A9B3C2'],
    guard: '#D9A441',
    guardWidth: 26,
    grip: '#5B3A22',
    pommel: '#D9A441',
    grain: 'rgba(70,80,100,0.4)',
  },
  steelSword: {
    length: 104,
    width: 15,
    blade: ['#FFFFFF', '#AAB5C4'],
    guard: '#66728A',
    guardWidth: 38,
    grip: '#7A4A2A',
    pommel: '#66728A',
    grain: 'rgba(70,80,100,0.45)',
  },
  knightSword: {
    length: 118,
    width: 17,
    blade: ['#FFFFFF', '#B3C3DA'],
    guard: '#F2B934',
    guardWidth: 46,
    grip: '#3A2E6E',
    pommel: '#F2B934',
    grain: 'rgba(60,90,150,0.45)',
  },
};

/**
 * A weapon gripped at `grip`, pointing `angle` radians clockwise from straight up, drawn at
 * the `scale` of the creature holding it. Draw the paw over the grip afterwards.
 */
export function drawWeapon(
  ctx: Ctx,
  kind: WeaponKind,
  grip: Point,
  angle: number,
  scale: number,
  t: number,
): void {
  ctx.save();
  ctx.translate(...grip);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (kind === 'magicStaff') drawStaff(ctx, t);
  else drawSword(ctx, SWORDS[kind], kind === 'knightSword' ? t : null);
  ctx.restore();
}

/** `shine` is the time for a magic blade's glint, or `null` for a plain one. */
function drawSword(ctx: Ctx, look: SwordLook, shine: number | null): void {
  const { length, width, blade } = look;
  const half = width / 2;
  roundRect(ctx, -4.5, -8, 9, 26, 3);
  fill(ctx, look.grip);
  stroke(ctx, OUTLINE, 2.6);
  circle(ctx, 0, 21, 6);
  fill(ctx, look.pommel);
  stroke(ctx, OUTLINE, 2.6);
  if (shine !== null) {
    addGlow(ctx, 0, -length * 0.55, length * 0.6, '#8FD3FF', 0.22 + 0.1 * wave(shine, 1));
  }
  const edge = ctx.createLinearGradient(-half, 0, half, 0);
  edge.addColorStop(0, blade[0]);
  edge.addColorStop(1, blade[1]);
  ctx.beginPath();
  ctx.moveTo(-half, -10);
  ctx.lineTo(-half, -length + width);
  ctx.lineTo(0, -length);
  ctx.lineTo(half, -length + width);
  ctx.lineTo(half, -10);
  ctx.closePath();
  fill(ctx, edge);
  stroke(ctx, OUTLINE, 3);
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(0, -length + width + 2);
  stroke(ctx, look.grain, 2);
  roundRect(ctx, -look.guardWidth / 2, -16, look.guardWidth, 8, 4);
  fill(ctx, look.guard);
  stroke(ctx, OUTLINE, 2.8);
  if (shine !== null) {
    circle(ctx, 0, -12, 4);
    fill(ctx, '#4FB0FF');
    stroke(ctx, OUTLINE, 1.8);
    sparkle(ctx, -half * 0.4, -length * 0.7, 9, shine, '#FFFFFF', 0.5 + 0.5 * wave(shine, 2));
  }
}

/** A wooden staff with a glowing orb held in a curl at the top. */
function drawStaff(ctx: Ctx, t: number): void {
  capsule(ctx, 0, 40, 0, -104, 7, OUTLINE);
  capsule(ctx, 0, 40, 0, -104, 4.4, '#A8743F');
  for (const y of [-20, 14]) {
    roundRect(ctx, -6.5, y, 13, 6, 2);
    fill(ctx, '#FFC93C');
    stroke(ctx, OUTLINE, 2);
  }
  const pulse = 0.5 + 0.5 * wave(t, 1);
  addGlow(ctx, 0, -120, 40 + 8 * pulse, '#C9A2FF', 0.35 + 0.15 * pulse);
  ctx.beginPath();
  ctx.moveTo(0, -104);
  ctx.bezierCurveTo(-22, -110, -20, -136, -4, -138);
  stroke(ctx, OUTLINE, 7);
  stroke(ctx, '#A8743F', 3.6);
  circle(ctx, 0, -121, 11);
  const orb = ctx.createRadialGradient(-4, -125, 1, 0, -121, 12);
  orb.addColorStop(0, '#FFFFFF');
  orb.addColorStop(0.4, '#D7B8FF');
  orb.addColorStop(1, '#7C4DFF');
  fill(ctx, orb);
  stroke(ctx, OUTLINE, 2.6);
  sparkle(ctx, 8, -134, 6 + 3 * pulse, t, '#FFFFFF', pulse);
}

/** A shield held at `at` (its middle), at the `scale` of the creature holding it. */
export function drawShield(ctx: Ctx, kind: ShieldKind, at: Point, scale: number, t: number): void {
  ctx.save();
  ctx.translate(...at);
  ctx.scale(scale, scale);
  ctx.lineJoin = 'round';
  if (kind === 'woodenShield') drawRoundShield(ctx);
  else drawHeaterShield(ctx, kind === 'crystalShield', t);
  ctx.restore();
}

function drawRoundShield(ctx: Ctx): void {
  const r = 36;
  circle(ctx, 0, 0, r);
  fill(ctx, '#C98B55');
  ctx.save();
  circle(ctx, 0, 0, r);
  ctx.clip();
  for (let x = -r + 12; x < r; x += 12) {
    ctx.beginPath();
    ctx.moveTo(x, -r);
    ctx.lineTo(x, r);
    stroke(ctx, 'rgba(110,60,25,0.5)', 2);
  }
  ellipse(ctx, -12, -14, 14, 9, -0.6);
  fill(ctx, 'rgba(255,255,255,0.25)');
  ctx.restore();
  circle(ctx, 0, 0, r - 3);
  stroke(ctx, '#8C95A6', 6);
  circle(ctx, 0, 0, r);
  stroke(ctx, OUTLINE, 3.2);
  circle(ctx, 0, 0, 9);
  fill(ctx, '#B7C0CE');
  stroke(ctx, OUTLINE, 2.6);
  dot(ctx, -2.5, -3, 2.6, 'rgba(255,255,255,0.8)');
}

/** The pointed shield with a crest — or, for the crystal one, made of glowing facets. */
function drawHeaterShield(ctx: Ctx, crystal: boolean, t: number): void {
  const outline = () => {
    ctx.beginPath();
    ctx.moveTo(-32, -34);
    ctx.quadraticCurveTo(0, -40, 32, -34);
    ctx.lineTo(32, 0);
    ctx.quadraticCurveTo(30, 30, 0, 46);
    ctx.quadraticCurveTo(-30, 30, -32, 0);
    ctx.closePath();
  };
  if (crystal) addGlow(ctx, 0, 0, 70, '#7FE3FF', 0.28 + 0.1 * wave(t, 1));
  outline();
  if (crystal) {
    const ice = ctx.createLinearGradient(-32, -36, 32, 46);
    ice.addColorStop(0, '#E6FCFF');
    ice.addColorStop(0.5, '#8EE4F7');
    ice.addColorStop(1, '#3FA7D6');
    fill(ctx, ice);
  } else {
    fill(ctx, '#3F67D2');
  }
  ctx.save();
  outline();
  ctx.clip();
  if (crystal) {
    ctx.beginPath();
    ctx.moveTo(0, -40);
    ctx.lineTo(0, 46);
    ctx.moveTo(-32, -6);
    ctx.lineTo(0, 10);
    ctx.lineTo(32, -6);
    ctx.moveTo(-20, -36);
    ctx.lineTo(0, 10);
    ctx.lineTo(20, -36);
    stroke(ctx, 'rgba(255,255,255,0.7)', 2);
  } else {
    ctx.fillStyle = '#5B84EA';
    ctx.fillRect(-40, -44, 40, 100);
    ctx.beginPath();
    ctx.moveTo(-26, 12);
    ctx.lineTo(0, -10);
    ctx.lineTo(26, 12);
    ctx.lineTo(26, 24);
    ctx.lineTo(0, 2);
    ctx.lineTo(-26, 24);
    ctx.closePath();
    fill(ctx, '#FFC93C');
    stroke(ctx, OUTLINE, 2.2);
  }
  ctx.restore();
  outline();
  stroke(ctx, crystal ? '#E8FBFF' : '#F2C14E', 5);
  outline();
  stroke(ctx, OUTLINE, 3.2);
  if (crystal) sparkle(ctx, -14, -18, 8, t, '#FFFFFF', 0.5 + 0.5 * wave(t, 2));
  else {
    circle(ctx, 0, -20, 5.5);
    fill(ctx, '#FFC93C');
    stroke(ctx, OUTLINE, 2.2);
  }
}
