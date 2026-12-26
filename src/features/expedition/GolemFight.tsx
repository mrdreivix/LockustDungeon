import {
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
} from 'react';
import {
  canCast,
  canUnleash,
  GOLEM_SKILLS,
  golemAdvance,
  golemCast,
  golemFindLight,
  golemGuard,
  golemLevel,
  golemLevelGold,
  golemLevelStars,
  golemPopOrb,
  golemRunStars,
  golemTap,
  golemTimeLeft,
  golemTrace,
  golemTraceLift,
  golemUnleash,
  isBroken,
  isDark,
  isFrozen,
  isPoisoned,
  LANTERN_MAX,
  litWeakPoint,
  SKILL_COST,
  startGolemLevel,
  type GolemEvent,
  type GolemSkill,
  type GolemState,
  type GolemStep,
} from '../../domain/expedition/golemFight';
import {
  heartsAfterWin,
  MAX_HALVES,
  PUFEK_HEARTS,
  shotInReach,
  type Shot,
  type Spot,
  type VolleyMove,
} from '../../domain/expedition/guardianMoves';
import type { Stars } from '../../domain/expedition/rooms';
import { pl } from '../../i18n/pl';
import {
  FIGHT_PUFEK_H,
  FIGHT_PUFEK_W,
  fightPufekScene,
  type FightPufekProps,
} from '../../render/scenes/fightPufek';
import { cx } from '../../ui/cx';
import { SceneCanvas } from '../../ui/SceneCanvas';
import { usePufek } from '../creature/usePufek';
import { MusicContext, useMusic } from '../music/musicContext';
import type { GuardianSoundName } from '../sound/guardianSoundSheet';
import { useSounds } from '../sound/soundContext';
import {
  GOLEM_ART as ART,
  GUARDIAN_ART,
  onGuardian,
  type GuardianArt,
  type Point,
} from './golemArt';
import styles from './GolemFight.module.css';

/*
 * Mszysty Strażnik on the whole screen, after the player's mock-up: the dungeon, the monster on
 * its floor, the life and shield bars over its head, the crosshair jumping between its runes,
 * and the cream panel below with the title, the combo, the three spells and the lantern's power.
 * Pufek stands in the corner with his hearts. The guardian's moves follow the player's mock-ups
 * too: a chip under the bars says what is coming; the turbo blow's rune glows over the guardian
 * (drawn with a finger), healing orbs float around it, shards fly at Pufek's golden ring, and the
 * dark is a canvas with holes of light where the player taps.
 * The fight itself is golemFight.ts; this file draws it and adds the juice: numbers, stone chips,
 * ice shards, the spark's flight, the "TARCZA ZŁAMANA!" banner, shakes and flashes.
 */

export interface GolemRunResult {
  readonly stars: Stars;
  readonly gold: number;
  readonly levelsWon: number;
}

type Phase = 'intro' | 'fight' | 'won' | 'lost';

interface Box {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

interface Layout {
  readonly w: number;
  readonly h: number;
  readonly golem: Box;
  readonly bars: Box;
  /** 1 on a 390 px wide screen: sizes of numbers and bits follow it. */
  readonly unit: number;
  /** Pufek in the corner, and his golden ring (the shards arrive at its edge). */
  readonly pufek: Box;
  readonly ring: { readonly x: number; readonly y: number; readonly r: number };
  /** Where the moves' places (shares of these boxes) go: the rune, the orbs, the hidden light. */
  readonly rune: Box;
  readonly orbs: Box;
  readonly search: Box;
}

type FxKind =
  | 'num'
  | 'chip'
  | 'shard'
  | 'burst'
  | 'banner'
  | 'slime'
  | 'ring'
  | 'bubble'
  | 'spark'
  | 'twinkle'
  | 'glare'
  | 'orbBurst'
  | 'orbFly'
  | 'guardArc'
  | 'shotBack'
  | 'shotAway'
  | 'lightBurst';

interface Fx {
  readonly id: number;
  readonly kind: FxKind;
  /** Game time it shows up (later for what a spark does when it lands), and how long it lives. */
  readonly at: number;
  readonly ttl: number;
  readonly style: CSSProperties;
  readonly className?: string;
  readonly url?: string;
  readonly text?: string;
  readonly sub?: string;
}

/** The panel's rounded top covers this much of the dungeon. */
const OVERLAP = 26;
const HUD_H = 66;
const FLIGHT_MS = 380;
/** How long the end of a level plays before its card. */
const WON_PAUSE_MS = 1300;
const LOST_PAUSE_MS = 900;

/** Pufek's box against the stage's width (at most this many px times the unit). */
const PUFEK_SHARE = 0.29;
const PUFEK_MAX = 130;
/** A tap in the dark lights this much around it, for this long; this near the light finds it. */
const LIGHT_PX = 90;
const LIGHT_MS = 1400;
const FOUND_PX = 50;
/** How a rune node looks and how near the finger must pass (px times the unit). */
const NODE_PX = 60;
const NODE_REACH_PX = 38;
/** The rising notes of the rune's nodes, one after another. */
const NODE_RATES = [1.25, 1.4, 1.6, 1.85, 2.1, 2.4] as const;
/** How long Pufek shows what happened to him. */
const MOOD_MS = 650;
/** The dark falls and lifts this fast. */
const DARK_IN_MS = 700;
const DARK_OUT_MS = 500;
const DARK_ALPHA = 0.82;
/** Shards glow white, so they show against crystals of their own colour. */
const SHOT_GLOW = 'drop-shadow(0 0 9px rgba(255, 250, 255, 1)) drop-shadow(0 0 3px #ffffff)';
/** The way the shard's picture points: from the end of its trail to its tip. */
const SHOT_TIP = Math.atan2(
  (ART.shot.tip[1] - ART.shot.tail[1]) * ART.shot.h,
  (ART.shot.tip[0] - ART.shot.tail[0]) * ART.shot.w,
);
/** Pufek looks up at the guardian. */
const PUFEK_LOOK = [0.7, -0.55] as const;

type ChipKind = 'turbo' | 'heal' | 'volley' | 'dark' | 'fury';
const CHIP_ICON: Readonly<Record<ChipKind, string>> = {
  turbo: '⚠',
  heal: '✚',
  volley: '⚔',
  dark: '☾',
  fury: '🔥',
};
const CHIP_CLASS: Readonly<Record<ChipKind, string | undefined>> = {
  turbo: styles.chipTurbo,
  heal: styles.chipHeal,
  volley: styles.chipVolley,
  dark: styles.chipDark,
  fury: styles.chipFury,
};

/**
 * The plain tap's pop, by what the tap hit: volume and the range of its playback rate. Small and
 * high on the shield, so that the weak point (the pop under the spark's ring) sounds like the
 * right target; full on the open guardian; deeper under a crit.
 */
const POP = {
  shield: [0.28, 1.18, 1.26],
  weakPoint: [0.4, 1.0, 1.06],
  open: [0.5, 0.95, 1.03],
  crit: [0.45, 0.86, 0.9],
} as const;
/** The pop climbs this much with each tap of a combo, up to POP_LIFT_TAPS taps. */
const POP_LIFT = 0.004;
const POP_LIFT_TAPS = 20;

function layoutFor(w: number, h: number, art: GuardianArt): Layout {
  const unit = Math.min(1.3, Math.max(0.8, w / 390));
  const barsW = Math.min(w * 0.62, 300);
  const barsH =
    barsW * (ART.hpBar.h / ART.hpBar.w) + 3 + barsW * (ART.shieldBar.h / ART.shieldBar.w);
  const ratio = art.w / art.h;
  const room = Math.max(160, h - OVERLAP - HUD_H - barsH - 10);
  const gw = Math.min(w * art.fit.w, room * art.fit.h * ratio);
  const gh = gw / ratio;
  const gx = (w - gw) / 2;
  const gy = h - OVERLAP + 6 - gh;
  const barsY = Math.max(HUD_H - 4, gy - barsH - 2);
  const pw = Math.min(w * PUFEK_SHARE, PUFEK_MAX * unit);
  const ph = pw * (FIGHT_PUFEK_H / FIGHT_PUFEK_W);
  const pufek = { x: 2 * unit, y: h - OVERLAP - 22 * unit - ph, w: pw, h: ph };
  // under the move's chip, which sits under the bars
  const top = barsY + barsH + 44 * unit;
  const chestX = gx + art.chest.x * gw;
  const chestY = gy + art.chest.y * gh;
  const rw = Math.min(gw * 0.66, 270 * unit);
  const rh = Math.min(gh * 0.46, 230 * unit);
  const rune = {
    x: Math.min(Math.max(chestX - rw / 2, 14), w - rw - 14),
    y: Math.max(top, Math.min(chestY - rh / 2, h - OVERLAP - rh - 30 * unit)),
    w: rw,
    h: rh,
  };
  const orbsY = top + 10 * unit;
  return {
    w,
    h,
    unit,
    golem: { x: gx, y: gy, w: gw, h: gh },
    bars: { x: (w - barsW) / 2, y: barsY, w: barsW, h: barsH },
    pufek,
    ring: { x: pufek.x + pw * 0.5, y: pufek.y + ph * 0.52, r: pw * 0.6 },
    rune,
    orbs: {
      x: w * 0.12,
      y: orbsY,
      w: w * 0.76,
      h: Math.max(110 * unit, Math.min(gy + gh * 0.8, pufek.y) - orbsY),
    },
    search: { x: w * 0.07, y: HUD_H + 10, w: w * 0.86, h: h - OVERLAP - 40 * unit - HUD_H - 10 },
  };
}

/** How far a point is from the segment a–b. */
function segmentDistance(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = dx * dx + dy * dy;
  const k =
    length === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / length));
  return Math.hypot(p.x - (a.x + k * dx), p.y - (a.y + k * dy));
}

/** A smooth path through points (Catmull–Rom as cubic curves), as SVG path data. */
function smoothPath(points: readonly Point[]): string {
  const first = points[0];
  if (!first) return '';
  const n = (value: number) => value.toFixed(1);
  let d = `M ${n(first.x)} ${n(first.y)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i] ?? first;
    const p1 = points[i] ?? first;
    const p2 = points[i + 1] ?? p1;
    const p3 = points[i + 2] ?? p2;
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    d += ` C ${n(c1.x)} ${n(c1.y)} ${n(c2.x)} ${n(c2.y)} ${n(p2.x)} ${n(p2.y)}`;
  }
  return d;
}

const HEART =
  'M12 21.2C5.4 16.4 1.6 12.6 1.6 8.2 1.6 5 4 2.8 6.9 2.8c2.1 0 4 1.2 5.1 3 1.1-1.8 3-3 5.1-3 2.9 0 5.3 2.2 5.3 5.4 0 4.4-3.8 8.2-10.4 13Z';

/** The points of a path, the last one pulled back by `gap` (so an arrow there shows). */
function guideTo(points: readonly Point[], gap: number): Point[] {
  const last = points.at(-1);
  const before = points.at(-2);
  if (!last || !before) return [...points];
  const d = Math.hypot(last.x - before.x, last.y - before.y) || 1;
  const k = Math.min(0.45, gap / d);
  return [
    ...points.slice(0, -1),
    { x: last.x + (before.x - last.x) * k, y: last.y + (before.y - last.y) * k },
  ];
}

/** One of Pufek's hearts: whole, half or empty. */
function Heart({ fill }: { readonly fill: number }) {
  return (
    <span className={styles.heart} aria-hidden="true">
      <svg viewBox="0 0 24 24" className={styles.heartEmpty}>
        <path d={HEART} />
      </svg>
      <svg
        viewBox="0 0 24 24"
        className={styles.heartFull}
        style={{
          clipPath: `inset(0 ${(100 - Math.max(0, Math.min(1, fill)) * 100).toFixed(1)}% 0 0)`,
        }}
      >
        <path d={HEART} />
      </svg>
    </span>
  );
}

/** Pufek's hearts, from halves. */
function Hearts({ halves }: { readonly halves: number }) {
  return (
    <>
      {Array.from({ length: PUFEK_HEARTS }, (_, i) => (
        <Heart key={i} fill={Math.max(0, Math.min(2, halves - i * 2)) / 2} />
      ))}
    </>
  );
}

function randomIn(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function pickOne<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)] as T;
}

function percent(value: number): string {
  return `${(value * 100).toFixed(3)}%`;
}

/** Motes floating up in a guardian's land (spores, sparks, embers…), the same for a level. */
const moteCache = new Map<
  number,
  readonly { readonly id: number; readonly style: CSSProperties }[]
>();
function motesFor(level: number) {
  const cached = moteCache.get(level);
  if (cached) return cached;
  const motes = Array.from({ length: 16 }, (_, id) => ({
    id,
    style: {
      left: `${randomIn(2, 98)}%`,
      width: `${randomIn(3, 7)}px`,
      animationDuration: `${randomIn(5, 10)}s`,
      animationDelay: `${-randomIn(0, 10)}s`,
      ['--drift' as string]: `${randomIn(-30, 30)}px`,
    } as CSSProperties,
  }));
  moteCache.set(level, motes);
  return motes;
}

/** Text with a thick dark outline under a coloured (or gradient) fill. */
function Outlined({ text, className }: { readonly text: string; readonly className?: string }) {
  return (
    <span className={cx(styles.outlined, className)}>
      <span className={styles.ink} aria-hidden="true">
        {text}
      </span>
      <span className={styles.fill}>{text}</span>
    </span>
  );
}

export function GolemFight({
  seed,
  strength,
  agility,
  comboMs,
  onDone,
}: {
  readonly seed: number;
  readonly strength: number;
  readonly agility: number;
  readonly comboMs: number;
  readonly onDone: (result: GolemRunResult) => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const golemRef = useRef<HTMLDivElement>(null);
  const flashRef = useRef<HTMLDivElement>(null);
  const primaryRef = useRef<HTMLButtonElement>(null);
  const skillRefs = useRef<Record<GolemSkill, HTMLButtonElement | null>>({
    spark: null,
    elixir: null,
    frost: null,
  });
  const [stageSize, setStageSize] = useState<{ readonly w: number; readonly h: number } | null>(
    null,
  );
  const layoutRef = useRef<Layout | null>(null);
  const artRef = useRef<GuardianArt>(GUARDIAN_ART.golem);
  const [phase, setPhase] = useState<Phase>('intro');
  const phaseRef = useRef<Phase>('intro');
  const [level, setLevel] = useState(1);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  const [announcement, setAnnouncement] = useState('');
  const [, render] = useReducer((n: number) => n + 1, 0);
  const tuning = useRef({ strength, agility, comboMs });
  tuning.current = { strength, agility, comboMs };
  const game = useRef<GolemState | null>(null);
  const run = useRef({
    levelsWon: 0,
    gold: 0,
    lantern: 0,
    lastStars: 0 as Stars,
    lastGold: 0,
    /** Pufek's hearts in halves, for the whole run; whether the last won level gave one back. */
    hearts: MAX_HALVES as number,
    rested: false,
  });
  const fxList = useRef<Fx[]>([]);
  const nextFx = useRef(1);
  const clock = useRef<{ pausedAt: number | null; pausedTotal: number }>({
    pausedAt: null,
    pausedTotal: 0,
  });
  const endAt = useRef<number | null>(null);
  const brokenFrom = useRef(0);
  const finished = useRef(false);
  const creature = usePufek();
  const pufekRef = useRef<HTMLDivElement>(null);
  const hurtRef = useRef<HTMLDivElement>(null);
  const darkRef = useRef<HTMLCanvasElement>(null);
  /** The finger drawing the rune: which pointer, and where it is now. */
  const trace = useRef<{ readonly pointerId: number; finger: Point } | null>(null);
  /** Taps in the dark: each lights a pool around it for a while (game time). */
  const lights = useRef<{ readonly x: number; readonly y: number; readonly at: number }[]>([]);
  /** The dark's fade: when it fell, and when the light came back (game time). */
  const dark = useRef<{ readonly from: number; readonly light: number | null } | null>(null);
  /** The last heal and volley seen: where their orbs and shards were when they end. */
  const lastMove = useRef<GolemState['move']>(null);
  /** Pufek's face for a moment after something happened to him. */
  const mood = useRef<{ eyes: FightPufekProps['eyes']; until: number }>({
    eyes: 'open',
    until: 0,
  });
  const nodeImage = useMemo(() => {
    if (typeof Image === 'undefined') return null;
    const image = new Image();
    image.src = ART.runeNode.url;
    return image;
  }, []);

  const gameNow = () => (clock.current.pausedAt ?? performance.now()) - clock.current.pausedTotal;

  const changePhase = (next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  };

  const setPausedBoth = (value: boolean) => {
    if (value === pausedRef.current) return;
    if (value) clock.current.pausedAt = performance.now();
    else if (clock.current.pausedAt !== null) {
      clock.current.pausedTotal += performance.now() - clock.current.pausedAt;
      clock.current.pausedAt = null;
    }
    pausedRef.current = value;
    setPaused(value);
  };

  // ---- layout ------------------------------------------------------------------------------
  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const update = () => {
      const size = { w: stage.clientWidth, h: stage.clientHeight };
      layoutRef.current = layoutFor(size.w, size.h, artRef.current);
      setStageSize(size);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  // ---- effects -----------------------------------------------------------------------------
  const spawn = ({ delay, ...fx }: Omit<Fx, 'id' | 'at'> & { readonly delay: number }) => {
    fxList.current.push({ ...fx, id: nextFx.current++, at: gameNow() + delay });
  };

  const golemPoint = (fraction: Point): Point => {
    const L = layoutRef.current;
    if (!L) return { x: 0, y: 0 };
    return { x: L.golem.x + fraction.x * L.golem.w, y: L.golem.y + fraction.y * L.golem.h };
  };

  /** Where the weak point's spot `index` of this guardian is on the screen. */
  const spotPoint = (index: number): Point =>
    golemPoint(artRef.current.spots[index] ?? artRef.current.chest);

  const unit = () => layoutRef.current?.unit ?? 1;

  const inBox = (box: Box | undefined, spot: Spot): Point =>
    box ? { x: box.x + spot.x * box.w, y: box.y + spot.y * box.h } : { x: 0, y: 0 };
  const runePoint = (spot: Spot) => inBox(layoutRef.current?.rune, spot);
  const orbPoint = (spot: Spot) => inBox(layoutRef.current?.orbs, spot);
  const lightPoint = (spot: Spot) => inBox(layoutRef.current?.search, spot);
  const muzzlePoint = () => golemPoint(artRef.current.muzzle);

  /** Where shards meet Pufek's ring: on the ring, facing the guardian they come from. */
  const meetPoint = (): Point => {
    const L = layoutRef.current;
    if (!L) return { x: 0, y: 0 };
    const from = muzzlePoint();
    const dx = from.x - L.ring.x;
    const dy = from.y - L.ring.y;
    const d = Math.hypot(dx, dy) || 1;
    return { x: L.ring.x + (dx / d) * L.ring.r, y: L.ring.y + (dy / d) * L.ring.r };
  };

  /** Where a shard is: on an arc from the guardian to Pufek's ring, then on towards him. */
  const shotAt = (shot: Shot, move: VolleyMove, now: number) => {
    const L = layoutRef.current;
    const a = muzzlePoint();
    const b = meetPoint();
    const lift = Math.hypot(b.x - a.x, b.y - a.y) * 0.22;
    const c = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - lift };
    const p = (now - shot.firedAt) / Math.max(1, shot.arriveAt - shot.firedAt);
    if (p <= 1 || !L) {
      const q = Math.max(0, Math.min(1, p));
      const r = 1 - q;
      return {
        x: r * r * a.x + 2 * r * q * c.x + q * q * b.x,
        y: r * r * a.y + 2 * r * q * c.y + q * q * b.y,
        angle: Math.atan2(r * (c.y - a.y) + q * (b.y - c.y), r * (c.x - a.x) + q * (b.x - c.x)),
        scale: 0.55 + 0.45 * q,
      };
    }
    const k = Math.min(1, ((now - shot.arriveAt) / Math.max(1, move.late)) * 0.6);
    return {
      x: b.x + (L.ring.x - b.x) * k,
      y: b.y + (L.ring.y - b.y) * k,
      angle: Math.atan2(b.y - c.y, b.x - c.x),
      scale: 1,
    };
  };

  /** Pufek's face for a moment: eyes shut when he is hit, a smile when he knocks a shard away. */
  const pufekFace = (eyes: FightPufekProps['eyes'], delay = 0) => {
    mood.current = { eyes, until: performance.now() + delay + MOOD_MS };
  };

  const number = (at: Point, text: string, variant: string, delay = 0, sub?: string) => {
    const u = unit();
    spawn({
      kind: 'num',
      ttl: variant === 'crit' || variant === 'sparkCrit' ? 1100 : 850,
      delay,
      className: styles[variant],
      text,
      sub,
      style: {
        left: at.x + randomIn(-10, 10) * u,
        top: at.y - 8 * u,
        ['--u' as string]: u,
        ['--dx' as string]: `${randomIn(-18, 18) * u}px`,
      },
    });
  };

  const bits = (at: Point, count: number, kind: 'chip' | 'shard', reach: number, delay = 0) => {
    const u = unit();
    for (let i = 0; i < count; i++) {
      const art =
        kind === 'chip'
          ? pickOne(ART.chips)
          : Math.random() < 0.12
            ? pickOne(ART.mushrooms)
            : pickOne(ART.shards);
      const angle = randomIn(0, Math.PI * 2);
      const distance = randomIn(0.45, 1) * reach * u;
      const size = (kind === 'chip' ? randomIn(0.32, 0.5) : randomIn(0.3, 0.52)) * u;
      spawn({
        kind,
        ttl: kind === 'chip' ? 650 : 950,
        delay,
        url: art.url,
        style: {
          left: at.x,
          top: at.y,
          width: art.w * size,
          ['--dx' as string]: `${Math.cos(angle) * distance}px`,
          ['--dy' as string]: `${Math.sin(angle) * distance * 0.8 - 14 * u}px`,
          ['--fall' as string]: `${randomIn(30, 70) * u}px`,
          ['--rot' as string]: `${randomIn(-260, 260)}deg`,
        },
      });
    }
  };

  const burst = (at: Point, size: number, delay = 0) => {
    spawn({
      kind: 'burst',
      ttl: 480,
      delay,
      url: ART.burst.url,
      style: {
        left: at.x,
        top: at.y,
        width: size * unit(),
        ['--rot' as string]: `${randomIn(0, 360)}deg`,
      },
    });
  };

  const ring = (at: Point, size: number, className: string, delay = 0) => {
    spawn({
      kind: 'ring',
      ttl: 520,
      delay,
      className,
      style: { left: at.x, top: at.y, width: size * unit(), height: size * unit() },
    });
  };

  const shake = (strength: 'small' | 'medium' | 'big', delay = 0) => {
    const stage = stageRef.current;
    if (!stage || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const d = { small: 3, medium: 6, big: 11 }[strength];
    stage.animate(
      [
        { transform: 'translate(0, 0)' },
        { transform: `translate(${-d}px, ${d * 0.6}px)` },
        { transform: `translate(${d * 0.8}px, ${-d * 0.5}px)` },
        { transform: `translate(${-d * 0.5}px, ${-d * 0.3}px)` },
        { transform: `translate(${d * 0.3}px, ${d * 0.2}px)` },
        { transform: 'translate(0, 0)' },
      ],
      { duration: strength === 'big' ? 420 : 260, delay, easing: 'ease-out' },
    );
  };

  const hitGolem = (delay = 0, strong = false) => {
    golemRef.current?.animate(
      [
        { transform: 'translateY(0) scale(1, 1)' },
        { transform: 'translateY(3px) scale(1.012, 0.985)' },
        { transform: 'translateY(0) scale(1, 1)' },
      ],
      { duration: 130, delay, easing: 'ease-out' },
    );
    // only the big hits flash: under fast taps a flash on each one would bleach the monster
    if (strong) {
      flashRef.current?.animate([{ opacity: 0.32 }, { opacity: 0 }], {
        duration: 140,
        delay,
        easing: 'ease-out',
      });
    }
  };

  const say = (text: string) => setAnnouncement(text);

  /** A blow or a shard lands on Pufek: he winces, the edges flash red, a heart goes. */
  const hurtPufek = (halves: number, delay = 0) => {
    const L = layoutRef.current;
    if (!L) return;
    pufekFace('closed', delay);
    number(
      { x: L.ring.x + 14 * unit(), y: L.pufek.y + 6 * unit() },
      pl.lab.golem.fx.hurt(halves),
      'hurt',
      delay,
    );
    if (!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      pufekRef.current?.animate(
        [
          { transform: 'translateX(0) rotate(0deg)' },
          { transform: 'translateX(-6px) rotate(-5deg)' },
          { transform: 'translateX(5px) rotate(4deg)' },
          { transform: 'translateX(-3px) rotate(-2deg)' },
          { transform: 'translateX(0) rotate(0deg)' },
        ],
        { duration: 380, delay, easing: 'ease-out' },
      );
    }
    hurtRef.current?.animate([{ opacity: 0.9 }, { opacity: 0 }], {
      duration: 600,
      delay,
      easing: 'ease-out',
    });
    say(pl.lab.golem.announce.hurt);
  };

  // ---- sounds ------------------------------------------------------------------------------
  const sounds = useSounds();
  const lastSound = useRef<Partial<Record<GuardianSoundName, number>>>({});

  /** A sound of the fight, panned to where it happened; the busy ones no more often than `gap`. */
  const sound = (
    name: GuardianSoundName,
    {
      volume = 1,
      rate = 1,
      at,
      delay = 0,
      gap = 0,
    }: {
      readonly volume?: number;
      readonly rate?: number;
      readonly at?: Point;
      readonly delay?: number;
      readonly gap?: number;
    } = {},
  ) => {
    const sheet = sounds.guardians();
    if (!sheet) return;
    const now = performance.now() + delay;
    if (now - (lastSound.current[name] ?? -Infinity) < gap) return;
    lastSound.current[name] = now;
    const L = layoutRef.current;
    const pan = at && L ? Math.max(-0.8, Math.min(0.8, (at.x / L.w - 0.5) * 1.1)) : 0;
    const play = () => sheet.play(name, { volume, rate, pan });
    if (delay > 0) window.setTimeout(play, delay);
    else play();
  };

  /** The tap's own sound (see POP); it rises a little as the combo grows. */
  const pop = (kind: keyof typeof POP, at: Point, delay: number) => {
    const [volume, low, high] = POP[kind];
    const combo = game.current?.combo ?? 1;
    const lift = 1 + Math.min(Math.max(combo - 1, 0), POP_LIFT_TAPS) * POP_LIFT;
    sound('tap', { volume, rate: randomIn(low, high) * lift, at, delay, gap: 40 });
  };

  // the sound files start loading as soon as the fight opens
  useEffect(() => {
    sounds.guardians();
    sounds.dungeon();
  }, [sounds]);

  // the dungeon hums under the fight while the music is on; the music steps back meanwhile
  const music = useContext(MusicContext);
  const { enabled: musicOn } = useMusic();
  useEffect(() => {
    const hum = sounds.dungeon();
    if (!hum || !musicOn) return;
    hum.start();
    const release = music?.duck() ?? null;
    return () => {
      hum.stop();
      release?.();
    };
  }, [sounds, music, musicOn]);

  /** What the fight did, drawn. `at` is where it happened (the tap, the weak point). */
  const show = (events: readonly GolemEvent[], at: Point | null, delay: number) => {
    const L = layoutRef.current;
    if (!L) return;
    const chest = golemPoint(artRef.current.chest);
    const where = at ?? chest;
    for (const event of events) {
      switch (event.kind) {
        case 'hit':
          pop(event.shielded ? 'shield' : event.crit ? 'crit' : 'open', where, delay);
          if (event.shielded) {
            number(where, `-${event.amount}`, 'steel', delay);
            ring(where, 54, styles.shieldRing ?? '', delay);
            bits(where, 1, 'chip', 50, delay);
          } else if (event.crit) {
            number(where, `-${event.amount}`, 'crit', delay, pl.lab.golem.crit);
            sound('crit', { volume: 0.55, rate: randomIn(0.94, 1.08), at: where, delay, gap: 80 });
            burst(where, 120, delay);
            bits(where, 3, 'chip', 80, delay);
            spawn({
              kind: 'twinkle',
              ttl: 700,
              delay,
              url: ART.twinkle.url,
              style: {
                left: where.x + 34 * unit(),
                top: where.y - 46 * unit(),
                width: 30 * unit(),
              },
            });
            shake('small', delay);
          } else {
            number(where, `-${event.amount}`, 'normal', delay);
            bits(where, 2, 'chip', 60, delay);
            ring(where, 46, styles.hitRing ?? '', delay);
          }
          hitGolem(delay, event.crit);
          break;
        case 'shieldHit':
          if (event.weakPoint) {
            pop('weakPoint', where, delay);
            number(where, `-${event.amount}`, 'shield', delay);
            sound('spark', { volume: 0.45, rate: randomIn(1.3, 1.45), at: where, delay, gap: 60 });
            burst(where, 150, delay);
            bits(where, 3, 'shard', 70, delay);
            hitGolem(delay, true);
          }
          break;
        case 'shieldBroken':
          brokenFrom.current = gameNow() + delay;
          // the lantern's own sound covers a shield it shatters
          if (!events.some((other) => other.kind === 'unleash')) {
            sound('ice', { volume: 0.85, at: chest, delay, gap: 200 });
          }
          spawn({
            kind: 'banner',
            ttl: 1500,
            delay,
            url: ART.banner.url,
            style: {
              left: L.golem.x + L.golem.w * 0.5,
              // below the lantern's big number when the light shattered the shield
              top:
                L.golem.y +
                L.golem.h *
                  (events.some((other) => other.kind === 'unleash' || other.kind === 'turboBroken')
                    ? 0.66
                    : 0.3),
              width: Math.min(L.w * 0.66, 330),
            },
          });
          bits(chest, 16, 'shard', 190, delay);
          ring(chest, L.golem.w * 0.9, styles.breakRing ?? '', delay);
          shake('big', delay);
          say(pl.lab.golem.announce.shieldBroken);
          break;
        case 'shieldBack':
          ring(chest, L.golem.w * 1.05, styles.backRing ?? '', delay);
          say(pl.lab.golem.announce.shieldBack);
          break;
        case 'poison': {
          const spot = golemPoint({ x: randomIn(0.3, 0.68), y: randomIn(0.25, 0.55) });
          sound('elixir', { volume: 0.2, rate: randomIn(1.1, 1.25), at: spot, delay, gap: 350 });
          number(spot, `-${event.amount}`, 'poison', delay);
          for (let i = 0; i < 3; i++) {
            spawn({
              kind: 'bubble',
              ttl: 900,
              delay: delay + i * 90,
              style: {
                left: spot.x + randomIn(-22, 22) * unit(),
                top: spot.y + randomIn(-6, 16) * unit(),
                width: randomIn(6, 12) * unit(),
                ['--rise' as string]: `${randomIn(40, 80) * unit()}px`,
              },
            });
          }
          break;
        }
        case 'heal': {
          const spot = golemPoint({
            x: artRef.current.chest.x + randomIn(-0.16, 0.16),
            y: artRef.current.chest.y + randomIn(-0.2, 0.05),
          });
          number(spot, pl.lab.golem.heal(event.amount), 'heal', delay);
          ring(spot, 40, styles.healRing ?? '', delay);
          break;
        }
        case 'spark':
          sound('spark', { volume: 0.9, at: where, delay });
          if (!event.onShield) sound('crit', { volume: 0.45, at: where, delay });
          if (event.onShield) number(where, `-${event.amount}`, 'sparkShield', delay);
          else number(where, `-${event.amount}`, 'sparkCrit', delay, pl.lab.golem.crit);
          bits(where, 5, event.onShield ? 'shard' : 'chip', 110, delay);
          shake('medium', delay);
          hitGolem(delay, true);
          break;
        case 'cast':
          if (event.weak) {
            number(
              { x: where.x, y: where.y - 54 * unit() },
              pl.lab.golem.weakHit,
              'weakHit',
              event.skill === 'spark' ? delay + FLIGHT_MS : delay,
            );
          }
          if (event.skill === 'elixir') {
            sound('elixir', { volume: 0.75, at: chest, delay });
            spawn({
              kind: 'slime',
              ttl: 1300,
              delay,
              url: ART.slime.url,
              style: {
                left: chest.x + 6 * unit(),
                top: chest.y - 8 * unit(),
                width: ART.slime.w * 0.42 * unit(),
              },
            });
            say(pl.lab.golem.announce.poisoned);
          } else if (event.skill === 'frost') {
            sound('ice', { volume: 0.7, rate: 0.82, at: chest, delay });
            bits(chest, 12, 'shard', 170, delay);
            ring(chest, L.golem.w * 1.1, styles.frostRing ?? '', delay);
            say(pl.lab.golem.announce.frozen);
          }
          break;
        case 'unleash':
          sound('lantern', { volume: 0.9, delay });
          spawn({
            kind: 'glare',
            ttl: 800,
            delay,
            style: {
              ['--x' as string]: `${chest.x}px`,
              ['--y' as string]: `${chest.y}px`,
            },
          });
          number(
            {
              x: chest.x,
              y: Math.max(L.golem.y + L.golem.h * 0.22, L.bars.y + L.bars.h + 40 * unit()),
            },
            `-${event.amount}`,
            'unleash',
            delay,
            pl.lab.golem.unleashSub,
          );
          burst(chest, 260, delay);
          burst(golemPoint({ x: 0.25, y: 0.3 }), 160, delay + 90);
          burst(golemPoint({ x: 0.75, y: 0.55 }), 160, delay + 170);
          bits(chest, 10, 'chip', 170, delay);
          shake('big', delay);
          hitGolem(delay, true);
          say(pl.lab.golem.announce.unleash);
          break;
        case 'move':
          if (event.move === 'turbo') {
            sound('lantern', { volume: 0.45, rate: 0.62, at: chest, delay });
            say(pl.lab.golem.announce.turbo);
          } else if (event.move === 'heal') {
            sound('elixir', { volume: 0.45, rate: 1.3, at: chest, delay });
            say(pl.lab.golem.announce.heal);
          } else if (event.move === 'volley') {
            say(pl.lab.golem.announce.volley);
          } else {
            sound('lantern', { volume: 0.5, rate: 0.5, delay });
            dark.current = { from: gameNow() + delay, light: null };
            lights.current = [];
            say(pl.lab.golem.announce.dark);
          }
          break;
        case 'runeNode':
          sound('spark', {
            volume: 0.4,
            rate: NODE_RATES[event.index] ?? 2.4,
            at: where,
            delay,
          });
          ring(where, 74, styles.nodeRing ?? '', delay);
          break;
        case 'runeFizzle':
          sound('tap', { volume: 0.3, rate: 0.7, delay });
          break;
        case 'turboBroken':
          sound('ice', { volume: 0.8, rate: 1.25, at: chest, delay });
          sound('crit', { volume: 0.5, rate: 1.1, at: chest, delay });
          number(
            { x: chest.x, y: Math.max(L.rune.y, L.bars.y + L.bars.h + 64 * unit()) },
            pl.lab.golem.fx.broken,
            'broken',
            delay,
          );
          burst(where, 200, delay);
          pufekFace('happy', delay);
          break;
        case 'turboStopped':
          sound('ice', { volume: 0.4, rate: 1.4, at: chest, delay });
          number(
            { x: chest.x, y: L.bars.y + L.bars.h + 64 * unit() },
            pl.lab.golem.fx.stopped,
            'stopped',
            delay,
          );
          break;
        case 'turboHit':
          sound('crit', { volume: 0.9, rate: 0.62, delay });
          burst({ x: L.ring.x, y: L.ring.y }, 170, delay);
          shake('big', delay);
          hurtPufek(event.damage, delay);
          break;
        case 'orbPopped':
          sound('tap', { volume: 0.65, rate: randomIn(1.55, 1.75), at: where, delay, gap: 30 });
          spawn({
            kind: 'orbBurst',
            ttl: 520,
            delay,
            url: ART.orbBurst.url,
            style: {
              left: where.x,
              top: where.y,
              width: 130 * unit(),
              ['--rot' as string]: `${randomIn(0, 360)}deg`,
            },
          });
          number(where, pl.lab.golem.fx.popped, 'popped', delay);
          break;
        case 'orbHeal': {
          const last = lastMove.current;
          const orb = last?.kind === 'heal' ? last.orbs.find((one) => one.id === event.id) : null;
          const from = orb ? orbPoint(orb) : chest;
          spawn({
            kind: 'orbFly',
            ttl: 430,
            delay,
            url: ART.orb.url,
            style: {
              left: from.x,
              top: from.y,
              width: 50 * unit(),
              ['--dx' as string]: `${chest.x - from.x}px`,
              ['--dy' as string]: `${chest.y - from.y}px`,
            },
          });
          sound('elixir', { volume: 0.5, rate: 0.85, at: chest, delay: delay + 300, gap: 400 });
          if (event.amount > 0) {
            number(chest, pl.lab.golem.heal(event.amount), 'heal', delay + 380);
            ring(chest, 60, styles.healRing ?? '', delay + 380);
          }
          break;
        }
        case 'shotFired':
          sound('spark', { volume: 0.3, rate: 0.7, at: muzzlePoint(), delay, gap: 120 });
          break;
        case 'shotDeflected': {
          const meet = meetPoint();
          const facing = Math.atan2(meet.y - L.ring.y, meet.x - L.ring.x);
          spawn({
            kind: 'guardArc',
            ttl: 420,
            delay,
            style: {
              left: meet.x,
              top: meet.y,
              width: 120 * unit(),
              height: 120 * unit(),
              ['--rot' as string]: `${facing}rad`,
            },
          });
          sound('ice', { volume: 0.55, rate: 1.6, at: meet, delay });
          const away = event.counter
            ? chest
            : { x: meet.x + 40 * unit(), y: meet.y - 160 * unit() };
          spawn({
            kind: event.counter ? 'shotBack' : 'shotAway',
            ttl: event.counter ? 280 : 520,
            delay,
            url: ART.shot.url,
            style: {
              left: meet.x,
              top: meet.y,
              width: 70 * unit(),
              filter: artRef.current.shot,
              ['--dx' as string]: `${away.x - meet.x}px`,
              ['--dy' as string]: `${away.y - meet.y}px`,
              ['--rot' as string]: `${Math.atan2(away.y - meet.y, away.x - meet.x) - SHOT_TIP}rad`,
            },
          });
          number(
            meet,
            event.counter ? pl.lab.golem.fx.counter : pl.lab.golem.fx.blocked,
            event.counter ? 'counter' : 'blocked',
            delay,
          );
          if (event.counter)
            sound('crit', { volume: 0.55, rate: 1.15, at: chest, delay: delay + 240 });
          pufekFace('happy', delay);
          break;
        }
        case 'counter':
          number(chest, `-${event.amount}`, event.onShield ? 'shield' : 'normal', delay + 260);
          hitGolem(delay + 260, true);
          break;
        case 'whiff':
          sound('tap', { volume: 0.25, rate: 0.75, delay });
          number({ x: L.ring.x, y: L.pufek.y - 6 * unit() }, pl.lab.golem.fx.early, 'early', delay);
          break;
        case 'shotHit':
          sound('crit', { volume: 0.7, rate: 0.72, at: { x: L.ring.x, y: L.ring.y }, delay });
          burst({ x: L.ring.x, y: L.ring.y }, 120, delay);
          shake('medium', delay);
          hurtPufek(event.damage, delay);
          break;
        case 'light':
          if (dark.current) dark.current = { ...dark.current, light: gameNow() + delay };
          if (event.found) {
            sound('lantern', { volume: 0.7, rate: 1.15, at: where, delay });
            spawn({
              kind: 'lightBurst',
              ttl: 700,
              delay,
              url: ART.runeNode.url,
              style: { left: where.x, top: where.y, width: 150 * unit() },
            });
            number(where, pl.lab.golem.fx.light, 'light', delay);
          } else {
            number(
              { x: L.w / 2, y: L.bars.y + L.bars.h + 70 * unit() },
              pl.lab.golem.fx.lightBack,
              'stopped',
              delay,
            );
          }
          say(pl.lab.golem.announce.light);
          break;
        case 'enraged':
          sound('crit', { volume: 0.8, rate: 0.55, delay });
          shake('big', delay);
          number(
            { x: chest.x, y: L.bars.y + L.bars.h + 74 * unit() },
            pl.lab.golem.fx.fury,
            'fury',
            delay,
          );
          say(pl.lab.golem.announce.fury);
          break;
        case 'won':
          sound('victory', { volume: 0.85, delay });
          bits(chest, 18, 'chip', 200, delay);
          bits(golemPoint({ x: 0.5, y: 0.7 }), 10, 'chip', 160, delay + 200);
          shake('big', delay);
          endAt.current = gameNow() + delay + WON_PAUSE_MS;
          break;
        case 'lost':
          shake('medium', delay);
          endAt.current = gameNow() + delay + LOST_PAUSE_MS;
          break;
      }
    }
  };

  const flySpark = (from: Point, to: Point) => {
    const [hx, hy] = ART.spark.head;
    const [tx, ty] = ART.spark.tail;
    const art = Math.hypot(hx - tx, hy - ty);
    const screen = Math.hypot(to.x - from.x, to.y - from.y);
    const scale = Math.max(0.2, screen / art);
    const angle = Math.atan2(to.y - from.y, to.x - from.x) - Math.atan2(hy - ty, hx - tx);
    spawn({
      kind: 'spark',
      ttl: FLIGHT_MS + 420,
      delay: 0,
      url: ART.spark.url,
      style: {
        left: from.x - tx * scale,
        top: from.y - ty * scale,
        width: ART.spark.w * scale,
        height: ART.spark.h * scale,
        transformOrigin: `${tx * scale}px ${ty * scale}px`,
        transform: `rotate(${angle}rad)`,
        ['--tx' as string]: `${tx * scale}px`,
        ['--ty' as string]: `${ty * scale}px`,
        ['--r' as string]: `${(art + 260) * scale}px`,
        ['--flight' as string]: `${FLIGHT_MS}ms`,
      },
    });
  };

  // ---- the end of a level ------------------------------------------------------------------
  const endLevel = () => {
    const g = game.current;
    if (!g?.result) return;
    if (g.result.won) {
      const stars = golemLevelStars(g.result, g.plan);
      const gold = golemLevelGold(g.plan.level, stars);
      const hearts = heartsAfterWin(g.hearts);
      run.current = {
        levelsWon: run.current.levelsWon + 1,
        gold: run.current.gold + gold,
        lantern: g.lantern,
        lastStars: stars,
        lastGold: gold,
        hearts,
        rested: hearts > g.hearts,
      };
      changePhase('won');
    } else {
      run.current = { ...run.current, hearts: 0, rested: false };
      changePhase('lost');
    }
  };

  const finish = () => {
    if (finished.current) return;
    finished.current = true;
    onDone({
      stars: golemRunStars(run.current.levelsWon),
      gold: run.current.gold,
      levelsWon: run.current.levelsWon,
    });
  };

  const begin = () => {
    fxList.current = [];
    endAt.current = null;
    trace.current = null;
    lights.current = [];
    dark.current = null;
    lastMove.current = null;
    game.current = startGolemLevel(level, tuning.current, (seed + level * 7919) >>> 0, gameNow(), {
      lantern: run.current.lantern,
      hearts: run.current.hearts,
    });
    changePhase('fight');
  };

  const nextLevel = () => {
    game.current = null;
    setLevel((before) => before + 1);
    changePhase('intro');
  };

  // ---- the frame loop ----------------------------------------------------------------------
  useEffect(() => {
    if (phase !== 'fight' || paused) return;
    let frame = requestAnimationFrame(function tick() {
      const now = gameNow();
      const g = game.current;
      if (g && !g.result) {
        const step = golemAdvance(g, now);
        game.current = step.state;
        if (step.events.length > 0) show(step.events, null, 0);
      }
      if (endAt.current !== null && now >= endAt.current) {
        endAt.current = null;
        endLevel();
      }
      fxList.current = fxList.current.filter((fx) => now - fx.at < fx.ttl);
      lights.current = lights.current.filter((light) => now - light.at < LIGHT_MS);
      render();
      frame = requestAnimationFrame(tick);
    });
    // the loop reads everything else through refs
    return () => cancelAnimationFrame(frame);
  }, [phase, paused]);

  // a hidden page pauses the fight
  useEffect(() => {
    const onHide = () => {
      if (document.hidden && phaseRef.current === 'fight') setPausedBoth(true);
    };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, []);

  // the card's main button takes the focus (Enter plays on)
  useEffect(() => {
    if (phase !== 'fight' || paused) primaryRef.current?.focus({ preventScroll: true });
  }, [phase, paused]);

  // the dark: a veil over the stage with holes of light where the player tapped, and around Pufek
  useLayoutEffect(() => {
    const canvas = darkRef.current;
    const L = layoutRef.current;
    if (!canvas || !L) return;
    const now = gameNow();
    const fading = dark.current;
    let alpha = 0;
    if (fading) {
      const fall = Math.max(0, Math.min(1, (now - fading.from) / DARK_IN_MS));
      const lift = fading.light === null ? 1 : Math.max(0, 1 - (now - fading.light) / DARK_OUT_MS);
      alpha = DARK_ALPHA * fall * lift;
      if (fading.light !== null && lift <= 0) dark.current = null;
    }
    if (alpha <= 0 || phaseRef.current !== 'fight') {
      if (canvas.width !== 0) {
        canvas.width = 0;
        canvas.height = 0;
      }
      return;
    }
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const width = Math.round(L.w * ratio);
    const height = Math.round(L.h * ratio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, L.w, L.h);
    ctx.fillStyle = `rgba(6, 4, 16, ${alpha})`;
    ctx.fillRect(0, 0, L.w, L.h);
    ctx.globalCompositeOperation = 'destination-out';
    const hole = (x: number, y: number, r: number, strength: number) => {
      const glow = ctx.createRadialGradient(x, y, 0, x, y, r);
      glow.addColorStop(0, `rgba(0, 0, 0, ${strength})`);
      glow.addColorStop(0.55, `rgba(0, 0, 0, ${strength * 0.75})`);
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    };
    // Pufek keeps a little light about him
    hole(L.ring.x, L.ring.y, L.pufek.w * 0.95, 0.8);
    for (const light of lights.current) {
      const k = 1 - (now - light.at) / LIGHT_MS;
      if (k > 0) hole(light.x, light.y, LIGHT_PX * L.unit, Math.min(1, k * 1.4));
    }
    ctx.globalCompositeOperation = 'source-over';
    // the hidden light glimmers when a pool of light reaches it
    const move = game.current?.move;
    if (move?.kind === 'dark' && nodeImage?.complete) {
      const spot = lightPoint(move.light);
      let seen = 0;
      for (const light of lights.current) {
        const k = 1 - (now - light.at) / LIGHT_MS;
        const near = 1 - Math.hypot(light.x - spot.x, light.y - spot.y) / (LIGHT_PX * L.unit);
        seen = Math.max(seen, k * Math.max(0, near));
      }
      if (seen > 0) {
        const size = 42 * L.unit;
        ctx.globalAlpha = Math.min(1, seen * 1.8) * (0.75 + 0.25 * Math.sin(now / 110));
        ctx.drawImage(nodeImage, spot.x - size / 2, spot.y - size / 2, size, size);
        ctx.globalAlpha = 1;
      }
    }
  });

  // ---- input -------------------------------------------------------------------------------
  const canAct = () => phaseRef.current === 'fight' && !pausedRef.current && !game.current?.result;

  const tap = (at: Point, onWeakPoint: boolean) => {
    const g = game.current;
    if (!g || !canAct()) return;
    act(golemTap(g, gameNow(), onWeakPoint), at);
  };

  /** A step of the fight the player made: kept, and shown where it happened. */
  const act = (step: GolemStep, at: Point | null) => {
    if (game.current?.move) lastMove.current = game.current.move;
    game.current = step.state;
    show(step.events, at, 0);
    render();
  };

  /** The finger went from `from` to `to`: every node of the rune it passed, in order, counts. */
  const traceTo = (from: Point, to: Point) => {
    for (let guard = 0; guard < 8; guard++) {
      const g = game.current;
      const move = g?.move;
      if (!g || move?.kind !== 'turbo' || !canAct()) return;
      const node = move.nodes[move.reached];
      if (!node) return;
      const point = runePoint(node);
      if (segmentDistance(point, from, to) > NODE_REACH_PX * unit()) return;
      act(golemTrace(g, move.reached, gameNow()), point);
    }
  };

  /** Pufek's guard: a tap by him knocks away the shard in reach. */
  const guard = () => {
    const g = game.current;
    if (!g || !canAct() || g.move?.kind !== 'volley') return;
    act(golemGuard(g, gameNow()), meetPoint());
  };

  const popOrb = (id: number, at: Point) => {
    const g = game.current;
    if (!g || !canAct()) return;
    act(golemPopOrb(g, id, gameNow()), at);
  };

  const rootPoint = (clientX: number, clientY: number): Point => {
    const rect = rootRef.current?.getBoundingClientRect();
    return { x: clientX - (rect?.left ?? 0), y: clientY - (rect?.top ?? 0) };
  };

  const onStagePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button > 0) return;
    const L = layoutRef.current;
    const g = game.current;
    if (!L || !g || !canAct()) return;
    const at = rootPoint(event.clientX, event.clientY);
    const move = g.move;
    // in the dark every tap lights a little; one near the hidden light finds it
    if (move?.kind === 'dark') {
      event.preventDefault();
      lights.current.push({ x: at.x, y: at.y, at: gameNow() });
      const light = lightPoint(move.light);
      if (Math.hypot(at.x - light.x, at.y - light.y) <= FOUND_PX * L.unit) {
        act(golemFindLight(g, gameNow()), light);
        return;
      }
    }
    // a press on the rune's first node begins drawing it
    if (move?.kind === 'turbo') {
      const node = move.nodes[move.reached];
      if (node) {
        const point = runePoint(node);
        if (Math.hypot(at.x - point.x, at.y - point.y) <= NODE_REACH_PX * L.unit) {
          event.preventDefault();
          try {
            // the finger keeps drawing even when it slips off the stage
            stageRef.current?.setPointerCapture(event.pointerId);
          } catch {
            // a pointer the browser does not know (a synthetic one): it draws without capture
          }
          trace.current = { pointerId: event.pointerId, finger: at };
          traceTo(at, at);
          return;
        }
      }
    }
    const id = g.plan.guardian.id;
    if (!onGuardian(id, (at.x - L.golem.x) / L.golem.w, (at.y - L.golem.y) / L.golem.h)) return;
    event.preventDefault();
    tap(at, false);
  };

  const onStagePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drawing = trace.current;
    if (!drawing || event.pointerId !== drawing.pointerId) return;
    const at = rootPoint(event.clientX, event.clientY);
    const from = drawing.finger;
    drawing.finger = at;
    traceTo(from, at);
  };

  const onStagePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const drawing = trace.current;
    if (!drawing || event.pointerId !== drawing.pointerId) return;
    trace.current = null;
    const g = game.current;
    if (g?.move?.kind === 'turbo' && canAct()) act(golemTraceLift(g, gameNow()), null);
  };

  const onWeakPointDown = (event: PointerEvent<HTMLButtonElement>, center: Point) => {
    event.stopPropagation();
    event.preventDefault();
    tap(center, true);
  };

  const cast = (skill: GolemSkill) => {
    const g = game.current;
    if (!g || !canAct()) return;
    const now = gameNow();
    const button = skillRefs.current[skill];
    if (!canCast(g, skill, now)) {
      button?.animate(
        [
          { transform: 'translateX(0)' },
          { transform: 'translateX(-4px)' },
          { transform: 'translateX(4px)' },
          { transform: 'translateX(0)' },
        ],
        { duration: 220 },
      );
      return;
    }
    const lit = litWeakPoint(g, now);
    const target =
      skill === 'spark' && lit ? spotPoint(lit.rune) : golemPoint(artRef.current.chest);
    const step = golemCast(g, skill, now);
    game.current = step.state;
    if (skill === 'spark' && button) {
      const rect = button.getBoundingClientRect();
      flySpark(rootPoint(rect.left + rect.width * 0.36, rect.top + rect.height * 0.34), target);
      show(step.events, target, FLIGHT_MS);
    } else {
      show(step.events, target, 0);
    }
    render();
  };

  /** Blask Latarni: the whole lantern at once, when it is full. */
  const unleash = () => {
    const g = game.current;
    if (!g || !canAct() || !canUnleash(g)) return;
    const step = golemUnleash(g, gameNow());
    game.current = step.state;
    show(step.events, null, 0);
    render();
  };

  // keys: space hits, 1–3 cast, 4 unleashes the lantern, Escape pauses
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' || event.key === 'p' || event.key === 'P') {
        if (phaseRef.current !== 'fight' || game.current?.result) return;
        event.preventDefault();
        setPausedBoth(!pausedRef.current);
        return;
      }
      if (!canAct() || event.repeat) return;
      const skill = { '1': 'spark', '2': 'elixir', '3': 'frost' }[event.key] as
        GolemSkill | undefined;
      if (skill) {
        event.preventDefault();
        cast(skill);
      } else if (event.key === '4') {
        event.preventDefault();
        unleash();
      } else if (event.key === 'f' || event.key === 'F') {
        event.preventDefault();
        guard();
      } else if (event.key === ' ' && !(event.target instanceof HTMLButtonElement)) {
        event.preventDefault();
        const g = game.current;
        const lit = g ? litWeakPoint(g, gameNow()) : null;
        if (lit) tap(spotPoint(lit.rune), true);
        else tap(golemPoint({ x: randomIn(0.3, 0.62), y: randomIn(0.3, 0.6) }), false);
      }
    };
    window.addEventListener('keydown', onKey);
    // the handlers read the fight through refs, so the first ones do for good
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // ---- drawing -----------------------------------------------------------------------------
  const now = gameNow();
  const g = game.current;
  const plan = g?.plan ?? golemLevel(level);
  const hp = g?.hp ?? plan.maxHp;
  const timeLeft = g ? golemTimeLeft(g, now) : plan.durationMs;
  const seconds = Math.ceil(timeLeft / 1000);
  const broken = g ? isBroken(g, now) : false;
  const frozen = g ? isFrozen(g, now) : false;
  const poisoned = g ? isPoisoned(g, now) : false;
  const won = g?.result?.won === true;
  const lit = g && phase === 'fight' ? litWeakPoint(g, now) : null;
  const combo = g && now - g.lastHitAt <= 1200 ? g.combo : 0;
  const lantern = g?.lantern ?? run.current.lantern;
  const lanternShare = lantern / LANTERN_MAX;
  const shieldShare = !g
    ? 1
    : broken && g.brokenUntil !== null
      ? Math.min(1, Math.max(0, (now - brokenFrom.current) / (g.brokenUntil - brokenFrom.current)))
      : Math.max(0, g.shield) / plan.maxShield;

  const art = GUARDIAN_ART[plan.guardian.id];
  const motes = motesFor(level);
  artRef.current = art;
  const L = stageSize ? layoutFor(stageSize.w, stageSize.h, art) : null;
  layoutRef.current = L;
  const guardianName = pl.lab.golem.guardians[plan.guardian.id].name;
  const glowW = L ? L.golem.w / (1 - 2 * art.glow.padX) : 0;
  const glowH = L ? L.golem.h / (1 - 2 * art.glow.padY) : 0;
  const weakSize = L ? Math.min(84, Math.max(56, L.golem.w * 0.2)) : 60;
  const ringC = 2 * Math.PI * 24;
  const lowTime = seconds <= 8 && phase === 'fight' && !g?.result;

  const hpInner = ART.hpBar.inner;
  const shInner = ART.shieldBar.inner;
  const lnInner = ART.lantern.bar.inner;
  const innerStyle = (
    inner: readonly number[],
    w: number,
    h: number,
    share: number,
  ): CSSProperties => {
    const [x0 = 0, y0 = 0, x1 = 0, y1 = 0] = inner;
    return {
      left: percent(x0 / w),
      top: percent(y0 / h),
      width: percent(((x1 - x0 + 1) / w) * Math.max(0, Math.min(1, share))),
      height: percent((y1 - y0 + 1) / h),
    };
  };

  const full = g !== null && phase === 'fight' && canUnleash(g);
  const move = g && phase === 'fight' && !g.result ? g.move : null;
  if (move) lastMove.current = move;
  // a finger drawing a rune that is gone lets go
  if (trace.current && move?.kind !== 'turbo') trace.current = null;
  const turbo = move?.kind === 'turbo' ? move : null;
  const heal = move?.kind === 'heal' ? move : null;
  const volley = move?.kind === 'volley' ? move : null;
  const darkened = g !== null && phase === 'fight' && isDark(g);
  const enraged = g?.enraged === true && phase === 'fight' && !g.result;
  const hearts = g?.hearts ?? run.current.hearts;
  const guardHot = volley !== null && now >= volley.guardFrom && shotInReach(volley, now) !== null;
  const moveShare = (from: number, until: number) =>
    Math.max(0, Math.min(1, (until - now) / Math.max(1, until - from)));
  const chip: { kind: ChipKind; text: string; share?: number } | null = turbo
    ? {
        kind: 'turbo',
        text: pl.lab.golem.moves.turbo(
          (Math.max(0, turbo.until - now) / 1000).toFixed(1).replace('.', ','),
        ),
        share: moveShare(turbo.from, turbo.until),
      }
    : heal
      ? {
          kind: 'heal',
          text: pl.lab.golem.moves.heal(heal.orbs.filter((orb) => !orb.popped).length),
          share: moveShare(heal.from, heal.until),
        }
      : volley
        ? {
            kind: 'volley',
            text: pl.lab.golem.moves.volley(
              Math.max(1, volley.shots.filter((shot) => shot.state !== 'waiting').length),
              volley.shots.length,
            ),
          }
        : darkened
          ? { kind: 'dark', text: pl.lab.golem.moves.dark }
          : enraged
            ? { kind: 'fury', text: pl.lab.golem.moves.fury }
            : null;
  const pufekProps: FightPufekProps = {
    creature,
    eyes: performance.now() < mood.current.until ? mood.current.eyes : 'open',
    look: PUFEK_LOOK,
  };
  const lanternText = darkened
    ? pl.lab.golem.lanternOut
    : full
      ? pl.lab.golem.unleash
      : pl.lab.golem.lantern(Math.floor(lantern));
  const shareForText = Math.max(0.001, lanternShare);

  const card = (children: ReactNode) => (
    <div className={styles.cardLayer}>
      <div className={styles.card} role="dialog" aria-modal="false">
        {children}
      </div>
    </div>
  );

  return (
    <div
      ref={rootRef}
      className={cx(styles.screen, paused && styles.paused)}
      onContextMenu={(event) => event.preventDefault()}
    >
      <div
        ref={stageRef}
        className={cx(styles.stage, frozen && styles.stageFrozen)}
        style={{
          backgroundImage: `url(${ART.dungeon})`,
          backgroundSize: L ? `${Math.round(Math.max(L.w, L.h * 0.7))}px auto` : undefined,
        }}
        onPointerDown={onStagePointerDown}
        onPointerMove={onStagePointerMove}
        onPointerUp={onStagePointerUp}
        onPointerCancel={onStagePointerUp}
      >
        <div className={styles.vault} aria-hidden="true" />
        {art.mood && (
          <div
            key={`mood-${level}`}
            className={styles.mood}
            style={{ ['--mood' as string]: art.mood }}
            aria-hidden="true"
          >
            {motes.map((mote) => (
              <span key={mote.id} className={styles.mote} style={mote.style} />
            ))}
          </div>
        )}
        {L && (
          <>
            <div
              key={level}
              className={cx(styles.golemBox, broken && styles.open, won && styles.crumble)}
              style={{ left: L.golem.x, top: L.golem.y, width: L.golem.w, height: L.golem.h }}
              role="img"
              aria-label={pl.lab.golem.monster(guardianName)}
            >
              <img
                className={cx(styles.glow, (!g || (!broken && !won)) && styles.glowOn)}
                src={art.glow.url}
                alt=""
                draggable={false}
                style={{
                  width: glowW,
                  height: glowH,
                  left: -(glowW - L.golem.w) / 2,
                  top: -(glowH - L.golem.h) / 2,
                }}
              />
              <div className={styles.shadow} />
              <div ref={golemRef} className={styles.golemHit}>
                <div
                  className={styles.golemBody}
                  style={{ ['--golem' as string]: `url(${art.url})` }}
                >
                  <img className={styles.golemImg} src={art.url} alt="" draggable={false} />
                  <div className={cx(styles.tint, styles.drained, broken && styles.tintOn)} />
                  <div className={cx(styles.tint, styles.poisonTint, poisoned && styles.tintOn)} />
                  <div className={cx(styles.tint, styles.frostTint, frozen && styles.tintOn)} />
                  <div
                    className={cx(styles.tint, styles.chargeTint, turbo && styles.tintOn)}
                    style={{
                      ['--charge' as string]: turbo ? 1 - moveShare(turbo.from, turbo.until) : 0,
                    }}
                  />
                  <div ref={flashRef} className={cx(styles.tint, styles.flash)} />
                </div>
              </div>
            </div>

            {lit && (
              <button
                key={lit.from}
                type="button"
                className={styles.weak}
                aria-label={pl.lab.golem.weakPoint}
                style={{
                  left: spotPoint(lit.rune).x,
                  top: spotPoint(lit.rune).y,
                  width: weakSize,
                  height: weakSize,
                  ['--life' as string]: `${Math.max(300, lit.until - lit.from)}ms`,
                }}
                onPointerDown={(event) => onWeakPointDown(event, spotPoint(lit.rune))}
                onClick={(event) => {
                  // a click without a pointer (a screen reader, the keyboard) hits it too
                  if (event.detail === 0) tap(spotPoint(lit.rune), true);
                }}
              >
                <img src={ART.crosshair} alt="" draggable={false} />
              </button>
            )}

            <div
              className={styles.bars}
              style={{ left: L.bars.x, top: L.bars.y, width: L.bars.w }}
              aria-hidden={phase === 'intro'}
            >
              <div
                className={styles.hpBar}
                style={{ backgroundImage: `url(${ART.hpBar.url})` }}
                role="meter"
                aria-valuemin={0}
                aria-valuemax={plan.maxHp}
                aria-valuenow={Math.max(0, hp)}
                aria-label={pl.lab.golem.lifeLabel(Math.max(0, hp), plan.maxHp)}
              >
                <div
                  className={styles.hpGhost}
                  style={innerStyle(hpInner, ART.hpBar.w, ART.hpBar.h, hp / plan.maxHp)}
                />
                <div
                  className={styles.hpFill}
                  style={{
                    ...innerStyle(hpInner, ART.hpBar.w, ART.hpBar.h, hp / plan.maxHp),
                    backgroundImage: `url(${ART.hpBar.fill})`,
                  }}
                />
                <span className={styles.hpText}>
                  {pl.lab.golem.life(Math.max(0, hp), plan.maxHp)}
                </span>
              </div>
              <div
                className={styles.shieldBar}
                style={{ backgroundImage: `url(${ART.shieldBar.url})` }}
                role="meter"
                aria-valuemin={0}
                aria-valuemax={plan.maxShield}
                aria-valuenow={broken ? 0 : Math.max(0, g?.shield ?? plan.maxShield)}
                aria-label={pl.lab.golem.shieldLabel(
                  broken ? 0 : Math.max(0, g?.shield ?? plan.maxShield),
                  plan.maxShield,
                )}
              >
                <div
                  className={cx(styles.shieldFill, broken && styles.regrow)}
                  style={{
                    ...innerStyle(shInner, ART.shieldBar.w, ART.shieldBar.h, shieldShare),
                    backgroundImage: broken ? undefined : `url(${ART.shieldBar.fill})`,
                  }}
                />
              </div>
            </div>

            {turbo && (
              <>
                <svg className={styles.runeLayer} width={L.w} height={L.h} aria-hidden="true">
                  <defs>
                    <marker
                      id="rune-arrow"
                      viewBox="0 0 10 10"
                      refX="6"
                      refY="5"
                      markerWidth="4.5"
                      markerHeight="4.5"
                      orient="auto"
                    >
                      <path d="M0 0 L10 5 L0 10 Z" className={styles.runeArrow} />
                    </marker>
                  </defs>
                  <path className={styles.runeUnder} d={smoothPath(turbo.nodes.map(runePoint))} />
                  <path
                    className={styles.runeGuide}
                    d={smoothPath(guideTo(turbo.nodes.map(runePoint), NODE_PX * 0.62 * L.unit))}
                    markerEnd="url(#rune-arrow)"
                  />
                  {turbo.reached > 1 && (
                    <path
                      className={styles.runeDone}
                      d={smoothPath(turbo.nodes.slice(0, turbo.reached).map(runePoint))}
                    />
                  )}
                  {trace.current &&
                    turbo.reached > 0 &&
                    (() => {
                      const node = turbo.nodes[turbo.reached - 1];
                      const finger = trace.current.finger;
                      if (!node) return null;
                      const last = runePoint(node);
                      return (
                        <line
                          className={styles.runeLive}
                          x1={last.x}
                          y1={last.y}
                          x2={finger.x}
                          y2={finger.y}
                        />
                      );
                    })()}
                </svg>
                {(() => {
                  const next = turbo.nodes[turbo.reached];
                  if (!next) return null;
                  const point = runePoint(next);
                  const size = NODE_PX * 1.5 * L.unit;
                  return (
                    <div
                      key={`next-${turbo.from}-${turbo.reached}`}
                      className={styles.nodeNextRing}
                      style={{ left: point.x, top: point.y, width: size, height: size }}
                      aria-hidden="true"
                    />
                  );
                })()}
                {turbo.nodes.map((node, index) => {
                  const point = runePoint(node);
                  return (
                    <img
                      key={`${turbo.from}-${index}`}
                      className={cx(
                        styles.runeNode,
                        index < turbo.reached && styles.nodeReached,
                        index === turbo.reached && styles.nodeNext,
                      )}
                      src={ART.runeNode.url}
                      alt=""
                      draggable={false}
                      style={{
                        left: point.x,
                        top: point.y,
                        width: NODE_PX * L.unit,
                        height: NODE_PX * L.unit,
                      }}
                    />
                  );
                })}
                {(() => {
                  // over the rune, under the chip
                  const top = Math.min(...turbo.nodes.map((node) => runePoint(node).y));
                  const center = L.rune.x + L.rune.w / 2;
                  return (
                    <div
                      className={styles.runeHint}
                      style={{
                        left: Math.min(Math.max(center, 112 * L.unit), L.w - 112 * L.unit),
                        top: Math.max(
                          top - NODE_PX * 0.5 * L.unit - 4 * L.unit,
                          L.bars.y + L.bars.h + 62 * L.unit,
                        ),
                      }}
                      aria-hidden="true"
                    >
                      <Outlined text={pl.lab.golem.moves.turboHint} />
                    </div>
                  );
                })()}
              </>
            )}

            {heal &&
              heal.orbs.map((orb) => {
                if (orb.popped) return null;
                const point = orbPoint(orb);
                const size = Math.max(54, 68 * L.unit);
                return (
                  <button
                    key={`${heal.from}-${orb.id}`}
                    type="button"
                    className={cx(styles.orb, heal.until - now < 1000 && styles.orbLate)}
                    aria-label={pl.lab.golem.orb}
                    style={{
                      left: point.x,
                      top: point.y,
                      width: size,
                      height: size,
                      animationDelay: `${-orb.id * 0.37}s`,
                    }}
                    onPointerDown={(event) => {
                      event.stopPropagation();
                      event.preventDefault();
                      popOrb(orb.id, point);
                    }}
                    onClick={(event) => {
                      if (event.detail === 0) popOrb(orb.id, point);
                    }}
                  >
                    <img src={ART.orb.url} alt="" draggable={false} />
                  </button>
                );
              })}

            <canvas ref={darkRef} className={styles.dark} aria-hidden="true" />

            {chip && (
              <div
                className={cx(styles.moveChip, CHIP_CLASS[chip.kind])}
                style={{ left: L.w / 2, top: L.bars.y + L.bars.h + 8 * L.unit }}
                aria-hidden="true"
              >
                <span className={styles.chipIcon}>{CHIP_ICON[chip.kind]}</span>
                <span>{chip.text}</span>
                {chip.share !== undefined && (
                  <span className={styles.chipTime}>
                    <span style={{ width: percent(chip.share) }} />
                  </span>
                )}
              </div>
            )}

            <div
              ref={pufekRef}
              className={styles.pufek}
              style={{ left: L.pufek.x, top: L.pufek.y, width: L.pufek.w, height: L.pufek.h }}
            >
              <SceneCanvas
                scene={fightPufekScene}
                sceneProps={pufekProps}
                label={pl.lab.golem.pufek}
                fit="contain"
                maxFps={30}
                className={styles.pufekCanvas}
              />
            </div>

            {volley && (
              <>
                <div
                  className={cx(styles.guardRing, guardHot && styles.guardHot)}
                  style={{
                    left: L.ring.x,
                    top: L.ring.y,
                    width: L.ring.r * 2,
                    height: L.ring.r * 2,
                  }}
                  aria-hidden="true"
                >
                  {guardHot && (
                    <span className={styles.guardPrompt}>
                      <Outlined text={pl.lab.golem.fx.guard} />
                    </span>
                  )}
                </div>
                {volley.shots.map((shot) => {
                  const flying =
                    shot.state === 'flying' || (shot.state === 'waiting' && now >= shot.firedAt);
                  if (!flying) return null;
                  const at = shotAt(shot, volley, now);
                  const width = 100 * L.unit * at.scale;
                  const height = width * (ART.shot.h / ART.shot.w);
                  const [mx, my] = ART.shot.middle;
                  return (
                    <img
                      key={`${volley.from}-${shot.id}`}
                      className={styles.shot}
                      src={ART.shot.url}
                      alt=""
                      draggable={false}
                      style={{
                        left: at.x - mx * width,
                        top: at.y - my * height,
                        width,
                        height,
                        transformOrigin: `${mx * 100}% ${my * 100}%`,
                        transform: `rotate(${at.angle - SHOT_TIP}rad)`,
                        filter: art.shot === 'none' ? SHOT_GLOW : `${art.shot} ${SHOT_GLOW}`,
                      }}
                    />
                  );
                })}
                <button
                  type="button"
                  className={styles.guardButton}
                  aria-label={pl.lab.golem.guardHelp}
                  style={{
                    left: L.ring.x - L.ring.r * 1.35,
                    top: L.ring.y - L.ring.r * 1.35,
                    width: L.ring.r * 2.7,
                    height: L.ring.r * 2.7,
                  }}
                  onPointerDown={(event) => {
                    event.stopPropagation();
                    event.preventDefault();
                    guard();
                  }}
                  onClick={(event) => {
                    if (event.detail === 0) guard();
                  }}
                />
              </>
            )}

            <div
              className={styles.hearts}
              style={{ left: 8 * L.unit, top: L.pufek.y + L.pufek.h - 2 * L.unit }}
              role="meter"
              aria-valuemin={0}
              aria-valuemax={MAX_HALVES}
              aria-valuenow={hearts}
              aria-label={pl.lab.golem.hearts(hearts, MAX_HALVES)}
            >
              <Hearts halves={hearts} />
            </div>
          </>
        )}

        <div className={styles.hud}>
          <div
            className={cx(
              styles.timer,
              lowTime && styles.timerLow,
              frozen && styles.timerFrozen,
              enraged && styles.timerFury,
            )}
            role="timer"
            aria-label={
              enraged
                ? pl.lab.golem.furyLabel
                : frozen
                  ? pl.lab.golem.frozenLabel(seconds)
                  : pl.lab.golem.timeLabel(seconds)
            }
          >
            <svg viewBox="0 0 56 56" aria-hidden="true">
              <circle className={styles.timerTrack} cx="28" cy="28" r="24" />
              <circle
                className={styles.timerArc}
                cx="28"
                cy="28"
                r="24"
                strokeDasharray={ringC}
                strokeDashoffset={ringC * (1 - timeLeft / plan.durationMs)}
              />
            </svg>
            <span>{frozen ? '❄' : enraged ? '!' : seconds}</span>
          </div>
          <button
            type="button"
            className={cx(styles.pill, styles.pause)}
            onClick={() => phase === 'fight' && !g?.result && setPausedBoth(!paused)}
            disabled={phase !== 'fight'}
            aria-label={pl.lab.golem.pause}
          >
            <span className={styles.pauseIcon} aria-hidden="true" />
          </button>
          <div className={styles.hudGap} />
          <div
            className={cx(styles.pill, styles.gold)}
            aria-label={pl.lab.golem.goldLabel(run.current.gold)}
          >
            <span aria-hidden="true">🪙</span> {run.current.gold}
          </div>
        </div>
        <div className={cx(styles.frostEdge, frozen && styles.frostEdgeOn)} aria-hidden="true" />
        <div className={cx(styles.furyEdge, enraged && styles.furyEdgeOn)} aria-hidden="true" />
        <div ref={hurtRef} className={styles.hurtEdge} aria-hidden="true" />
      </div>

      <div className={styles.panel}>
        <div className={styles.head}>
          <div>
            <p className={styles.kicker}>{pl.lab.golem.kicker(level)}</p>
            <h2 className={styles.title}>{guardianName}</h2>
          </div>
          <div
            key={combo >= 2 ? combo : 'off'}
            className={cx(styles.combo, combo >= 2 && styles.comboOn)}
            style={{ backgroundImage: `url(${ART.combo.url})` }}
            aria-hidden={combo < 2}
          >
            <span className={styles.comboText}>{pl.lab.golem.combo(Math.max(2, combo))}</span>
          </div>
        </div>

        <div className={cx(styles.skills, darkened && styles.skillsDark)}>
          {GOLEM_SKILLS.map((skill) => {
            const ready = g ? canCast(g, skill, now) : false;
            const used = skill === 'frost' && g?.frostUsed === true && !frozen;
            const active =
              (skill === 'elixir' && poisoned && g?.poison ? (g.poison.until - now) / 6000 : 0) ||
              (skill === 'frost' && frozen && g?.frost ? (g.frost.until - now) / 5000 : 0);
            return (
              <button
                key={skill}
                ref={(element) => {
                  skillRefs.current[skill] = element;
                }}
                type="button"
                className={cx(
                  styles.skill,
                  ready && phase === 'fight' && styles.skillReady,
                  !ready && styles.skillLocked,
                  used && styles.skillUsed,
                )}
                aria-label={pl.lab.golem.skillHelp[skill]}
                aria-disabled={!ready}
                onPointerDown={(event) => {
                  event.preventDefault();
                  cast(skill);
                }}
                onClick={(event) => {
                  if (event.detail === 0) cast(skill);
                }}
              >
                <span
                  className={styles.skillArt}
                  style={{ backgroundImage: `url(${ART.skills[skill]})` }}
                />
                <span className={styles.cost}>
                  {used ? pl.lab.golem.used : pl.lab.golem.cost(SKILL_COST[skill])}
                </span>
                {plan.guardian.weakness === skill && (
                  <span className={styles.weakBadge}>{pl.lab.golem.weakBadge}</span>
                )}
                {active > 0 && (
                  <span className={styles.active}>
                    <span style={{ width: percent(Math.min(1, active)) }} />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div
          className={cx(
            styles.lantern,
            lantern >= SKILL_COST.spark && !darkened && styles.lanternLit,
            full && styles.lanternFull,
            darkened && styles.lanternDark,
          )}
          role="meter"
          aria-valuemin={0}
          aria-valuemax={LANTERN_MAX}
          aria-valuenow={Math.floor(lantern)}
          aria-label={pl.lab.golem.lantern(Math.floor(lantern))}
        >
          <img className={styles.lanternTrack} src={ART.lantern.bar.url} alt="" draggable={false} />
          <span
            className={styles.lanternTextLight}
            style={innerStyle(lnInner, ART.lantern.bar.w, ART.lantern.bar.h, 1)}
            aria-hidden="true"
          >
            {lanternText}
          </span>
          <div
            className={styles.lanternFill}
            style={{
              ...innerStyle(lnInner, ART.lantern.bar.w, ART.lantern.bar.h, lanternShare),
              backgroundImage: `url(${ART.lantern.fill.url})`,
            }}
          >
            <span
              className={styles.lanternTextDark}
              style={{ width: `calc(100% / ${shareForText})` }}
              aria-hidden="true"
            >
              {lanternText}
            </span>
          </div>
          {full && (
            <button
              type="button"
              className={styles.unleashButton}
              aria-label={pl.lab.golem.unleashHelp}
              onPointerDown={(event) => {
                event.preventDefault();
                unleash();
              }}
              onClick={(event) => {
                if (event.detail === 0) unleash();
              }}
            />
          )}
          <img
            className={styles.lanternIcon}
            src={ART.lantern.icon.url}
            alt=""
            draggable={false}
            style={{
              left: percent(ART.lantern.icon.x / ART.lantern.bar.w),
              top: percent(ART.lantern.icon.y / ART.lantern.bar.h),
              width: percent(ART.lantern.icon.w / ART.lantern.bar.w),
            }}
          />
        </div>
      </div>

      <div className={styles.fxLayer} aria-hidden="true">
        {fxList.current.map((fx) => {
          if (now < fx.at) return null;
          const style = fx.style;
          switch (fx.kind) {
            case 'num':
              return (
                <div key={fx.id} className={cx(styles.num, fx.className)} style={style}>
                  <Outlined text={fx.text ?? ''} className={styles.numMain} />
                  {fx.sub && <Outlined text={fx.sub} className={styles.numSub} />}
                </div>
              );
            case 'ring':
            case 'bubble':
            case 'glare':
            case 'guardArc':
              return (
                <div key={fx.id} className={cx(styles[fx.kind], fx.className)} style={style} />
              );
            case 'spark':
              return (
                <div key={fx.id} className={styles.spark} style={style}>
                  <img src={fx.url} alt="" draggable={false} />
                </div>
              );
            case 'chip':
            case 'shard':
              return (
                <div key={fx.id} className={styles.flyX} style={style}>
                  <div className={styles.flyY}>
                    <img className={styles.bit} src={fx.url} alt="" draggable={false} />
                  </div>
                </div>
              );
            default:
              return (
                <img
                  key={fx.id}
                  className={styles[fx.kind]}
                  src={fx.url}
                  alt=""
                  draggable={false}
                  style={style}
                />
              );
          }
        })}
      </div>

      <p className={styles.srOnly} aria-live="polite">
        {announcement}
      </p>

      {phase === 'intro' &&
        card(
          <>
            <p className={styles.cardKicker}>{pl.lab.golem.intro.title(level)}</p>
            <h3 className={styles.cardTitle}>{guardianName}</h3>
            <p className={styles.cardStats}>
              {pl.lab.golem.intro.stats(plan.maxHp, Math.round(plan.durationMs / 1000))}
            </p>
            <p className={styles.cardText}>
              {pl.lab.golem.guardians[plan.guardian.id].quirk ??
                pl.lab.golem.intro.tips[
                  Math.floor((level - 1) / 5) % pl.lab.golem.intro.tips.length
                ]}
            </p>
            <p className={styles.cardMove}>{pl.lab.golem.guardians[plan.guardian.id].move}</p>
            {plan.guardian.weakness && (
              <p className={styles.cardWeakness}>
                {pl.lab.golem.weakness(pl.lab.golem.skills[plan.guardian.weakness])}
              </p>
            )}
            <p
              className={styles.cardHearts}
              aria-label={pl.lab.golem.hearts(run.current.hearts, MAX_HALVES)}
            >
              <Hearts halves={run.current.hearts} />
            </p>
            <button ref={primaryRef} type="button" className={styles.primary} onClick={begin}>
              {pl.lab.golem.intro.go}
            </button>
          </>,
        )}

      {phase === 'won' &&
        card(
          <>
            <h3 className={styles.cardTitle}>{pl.lab.golem.won.title}</h3>
            <p className={styles.cardStars} aria-label={pl.lab.starsLabel(run.current.lastStars)}>
              {[1, 2, 3].map((star) => (
                <span key={star} className={star <= run.current.lastStars ? styles.starOn : ''}>
                  ★
                </span>
              ))}
            </p>
            <p className={styles.cardGold}>{pl.lab.golem.won.gold(run.current.lastGold)}</p>
            {run.current.rested && <p className={styles.cardRest}>{pl.lab.golem.won.rest}</p>}
            <button ref={primaryRef} type="button" className={styles.primary} onClick={nextLevel}>
              {pl.lab.golem.won.next(level + 1)}
            </button>
            <button type="button" className={styles.secondary} onClick={finish}>
              {pl.lab.golem.won.take(run.current.gold)}
            </button>
          </>,
        )}

      {phase === 'lost' &&
        card(
          <>
            <h3 className={styles.cardTitle}>{pl.lab.golem.lost.title}</h3>
            <p className={styles.cardText}>{pl.lab.golem.lost.text}</p>
            <p className={styles.cardStats}>
              {pl.lab.golem.lost.summary(run.current.levelsWon, run.current.gold)}
            </p>
            <button ref={primaryRef} type="button" className={styles.primary} onClick={finish}>
              {pl.lab.golem.lost.end}
            </button>
          </>,
        )}

      {paused &&
        phase === 'fight' &&
        card(
          <>
            <h3 className={styles.cardTitle}>{pl.lab.golem.paused.title}</h3>
            <button
              ref={primaryRef}
              type="button"
              className={styles.primary}
              onClick={() => setPausedBoth(false)}
            >
              {pl.lab.golem.paused.resume}
            </button>
            <button type="button" className={styles.secondary} onClick={finish}>
              {pl.lab.golem.paused.flee}
            </button>
          </>,
        )}
    </div>
  );
}
