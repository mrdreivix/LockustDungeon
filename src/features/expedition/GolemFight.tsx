import {
  useContext,
  useEffect,
  useLayoutEffect,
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
  golemLevel,
  golemLevelGold,
  golemLevelStars,
  golemRunStars,
  golemTap,
  golemTimeLeft,
  golemUnleash,
  isBroken,
  isFrozen,
  isPoisoned,
  LANTERN_MAX,
  litWeakPoint,
  SKILL_COST,
  startGolemLevel,
  type GolemEvent,
  type GolemSkill,
  type GolemState,
} from '../../domain/expedition/golemFight';
import type { Stars } from '../../domain/expedition/rooms';
import { pl } from '../../i18n/pl';
import { cx } from '../../ui/cx';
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
  | 'glare';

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
  return {
    w,
    h,
    unit,
    golem: { x: gx, y: gy, w: gw, h: gh },
    bars: { x: (w - barsW) / 2, y: barsY, w: barsW, h: barsH },
  };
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
  const run = useRef({ levelsWon: 0, gold: 0, lantern: 0, lastStars: 0 as Stars, lastGold: 0 });
  const fxList = useRef<Fx[]>([]);
  const nextFx = useRef(1);
  const clock = useRef<{ pausedAt: number | null; pausedTotal: number }>({
    pausedAt: null,
    pausedTotal: 0,
  });
  const endAt = useRef<number | null>(null);
  const brokenFrom = useRef(0);
  const finished = useRef(false);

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
                L.golem.h * (events.some((other) => other.kind === 'unleash') ? 0.66 : 0.3),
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
      run.current = {
        levelsWon: run.current.levelsWon + 1,
        gold: run.current.gold + gold,
        lantern: g.lantern,
        lastStars: stars,
        lastGold: gold,
      };
      changePhase('won');
    } else {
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
    game.current = startGolemLevel(
      level,
      tuning.current,
      (seed + level * 7919) >>> 0,
      gameNow(),
      run.current.lantern,
    );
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

  // ---- input -------------------------------------------------------------------------------
  const canAct = () => phaseRef.current === 'fight' && !pausedRef.current && !game.current?.result;

  const tap = (at: Point, onWeakPoint: boolean) => {
    const g = game.current;
    if (!g || !canAct()) return;
    const step = golemTap(g, gameNow(), onWeakPoint);
    game.current = step.state;
    show(step.events, at, 0);
    render();
  };

  const rootPoint = (clientX: number, clientY: number): Point => {
    const rect = rootRef.current?.getBoundingClientRect();
    return { x: clientX - (rect?.left ?? 0), y: clientY - (rect?.top ?? 0) };
  };

  const onStagePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button > 0) return;
    const L = layoutRef.current;
    if (!L || !canAct()) return;
    const at = rootPoint(event.clientX, event.clientY);
    const id = game.current?.plan.guardian.id ?? 'golem';
    if (!onGuardian(id, (at.x - L.golem.x) / L.golem.w, (at.y - L.golem.y) / L.golem.h)) return;
    event.preventDefault();
    tap(at, false);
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
  const lanternText = full ? pl.lab.golem.unleash : pl.lab.golem.lantern(Math.floor(lantern));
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
          </>
        )}

        <div className={styles.hud}>
          <div
            className={cx(styles.timer, lowTime && styles.timerLow, frozen && styles.timerFrozen)}
            role="timer"
            aria-label={
              frozen ? pl.lab.golem.frozenLabel(seconds) : pl.lab.golem.timeLabel(seconds)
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
            <span>{frozen ? '❄' : seconds}</span>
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

        <div className={styles.skills}>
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
            lantern >= SKILL_COST.spark && styles.lanternLit,
            full && styles.lanternFull,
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
            {plan.guardian.weakness && (
              <p className={styles.cardWeakness}>
                {pl.lab.golem.weakness(pl.lab.golem.skills[plan.guardian.weakness])}
              </p>
            )}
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
