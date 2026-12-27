import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type PointerEvent,
} from 'react';
import { searchStash, type Item } from '../../domain/expedition/items';
import { seeded } from '../../domain/expedition/random';
import { pl } from '../../i18n/pl';
import { cx } from '../../ui/cx';
import { useSounds } from '../sound/soundContext';
import { GOLEM_ART } from './golemArt';
import { DIG_LOOKS, DUST, type DigSpot, type Scene } from './sceneArt';
import styles from './SearchScene.module.css';
import { LootPile, type Taking } from './Stashes';

/*
 * A painted room to search: the room's picture with things on it to dig through. A tap on one (a
 * pile of bricks) knocks a layer off: a puff of dust rises, the pile turns into the next, smaller
 * picture while the dust is thickest, stone chips fly and it thuds. Dug out, it glints and shows
 * what lay under it, to be taken into the backpack. More things to dig through, in more rooms,
 * are entries in sceneArt.ts.
 */

/** The puff of dust plays this long; the pile swaps when it is thickest (its fourth frame). */
const DUST_MS = 720;
const SWAP_MS = 240;
/** A tap waits this long after the last one, so that no layer goes unseen. */
const TAP_GAP_MS = 300;
/** Chips fly this long; the found things show up once the dust has settled. */
const CHIP_MS = 650;
const FOUND_AFTER_MS = 420;
const GLINT_MS = 1300;

interface Chip {
  readonly url: string;
  /** Where it flies, in its own widths and heights, and how far it turns. */
  readonly dx: number;
  readonly dy: number;
  readonly turn: number;
  /** Its width, as a share of the pile's. */
  readonly size: number;
}

interface Puff {
  readonly id: number;
  readonly chips: readonly Chip[];
}

let nextPuff = 1;

function randomIn(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function chipsOf(count: number): Chip[] {
  return Array.from({ length: count }, (_, i) => {
    const art = GOLEM_ART.chips[Math.floor(Math.random() * GOLEM_ART.chips.length)];
    const side = i % 2 === 0 ? -1 : 1;
    return {
      url: art?.url ?? '',
      dx: side * randomIn(1.5, 5),
      dy: -randomIn(2.5, 5.5),
      turn: side * randomIn(120, 300),
      size: randomIn(0.045, 0.075),
    };
  });
}

function percent(value: number): string {
  return `${(value * 100).toFixed(3)}%`;
}

/** One thing to dig through, standing in the room. */
function Dig({
  spot,
  scene,
  onDug,
}: {
  readonly spot: DigSpot;
  readonly scene: Scene;
  readonly onDug: () => void;
}) {
  const look = DIG_LOOKS[spot.look];
  const last = look.stages.length - 1;
  const [stage, setStage] = useState(0);
  const [puffs, setPuffs] = useState<Puff[]>([]);
  const [glint, setGlint] = useState(false);
  /** The layer the taps have reached (ahead of the picture, which swaps under the dust). */
  const reached = useRef(0);
  const lastTap = useRef(-Infinity);
  const timers = useRef<number[]>([]);
  const body = useRef<HTMLSpanElement>(null);
  const sounds = useSounds();

  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), []);

  const later = (ms: number, run: () => void) => {
    timers.current.push(window.setTimeout(run, ms));
  };

  const dig = () => {
    const now = performance.now();
    if (reached.current >= last || now - lastTap.current < TAP_GAP_MS) return;
    lastTap.current = now;
    reached.current += 1;
    const layer = reached.current;
    const id = nextPuff++;
    setPuffs((before) => [...before, { id, chips: chipsOf(5) }]);
    // the pile gives under the blow
    body.current?.animate(
      [
        { transform: 'scale(1, 1)' },
        { transform: 'scale(1.05, 0.93)', offset: 0.35 },
        { transform: 'scale(1, 1)' },
      ],
      { duration: 240, easing: 'ease-out' },
    );
    // a heavy thud and stones crumbling
    const sheet = sounds.guardians();
    sheet?.play('crit', { volume: 0.32, rate: randomIn(0.46, 0.54) });
    sheet?.play('ice', { volume: 0.15, rate: randomIn(0.52, 0.6) });
    later(SWAP_MS, () => {
      setStage(layer);
      if (layer === last) {
        later(FOUND_AFTER_MS, () => {
          setGlint(true);
          onDug();
        });
        later(FOUND_AFTER_MS + GLINT_MS, () => setGlint(false));
      }
    });
    later(Math.max(DUST_MS, CHIP_MS), () =>
      setPuffs((before) => before.filter((puff) => puff.id !== id)),
    );
  };

  const dug = stage >= last;
  const name = pl.lab.stashes[spot.stash];
  // the box of its pictures, standing on its line
  const height = spot.w * (look.h / look.w) * (scene.w / scene.h);
  const box: CSSProperties = {
    left: percent(spot.x - spot.w / 2),
    top: percent(spot.y - height),
    width: percent(spot.w),
    aspectRatio: `${look.w} / ${look.h}`,
  };

  return (
    <button
      type="button"
      className={cx(styles.dig, dug && styles.digDone)}
      style={box}
      aria-label={dug ? pl.lab.scene.dug(name) : pl.lab.scene.dig(name, last - reached.current)}
      aria-disabled={dug}
      onPointerDown={(event: PointerEvent<HTMLButtonElement>) => {
        if (event.button > 0) return;
        event.preventDefault();
        dig();
      }}
      onClick={(event: MouseEvent<HTMLButtonElement>) => {
        // a click without a pointer (the keyboard, a screen reader) digs too
        if (event.detail === 0) dig();
      }}
    >
      <span className={styles.shadow} aria-hidden="true" />
      <span ref={body} className={styles.body} aria-hidden="true">
        {look.stages.map((url, i) => (
          <img
            key={url}
            className={cx(styles.layer, i === stage && styles.layerOn)}
            src={url}
            alt=""
            draggable={false}
          />
        ))}
      </span>
      {puffs.map((puff) => (
        <span key={puff.id} className={styles.puff} aria-hidden="true">
          <span
            className={styles.dust}
            style={{
              backgroundImage: `url(${DUST.url})`,
              aspectRatio: `${DUST.w} / ${DUST.h}`,
              animationDuration: `${DUST_MS}ms`,
            }}
          />
          {puff.chips.map((chip, i) => (
            <img
              key={i}
              className={styles.chip}
              src={chip.url}
              alt=""
              draggable={false}
              style={
                {
                  width: percent(chip.size),
                  animationDuration: `${CHIP_MS}ms`,
                  '--dx': chip.dx,
                  '--dy': chip.dy,
                  '--turn': `${chip.turn}deg`,
                } as CSSProperties
              }
            />
          ))}
        </span>
      ))}
      {glint && (
        <img
          className={styles.glint}
          src={GOLEM_ART.twinkle.url}
          alt=""
          draggable={false}
          aria-hidden="true"
        />
      )}
    </button>
  );
}

/** A painted room with its things to dig through, and what was found under them. */
export function SearchScene({
  scene,
  roomSeed,
  luck,
  taking,
}: {
  readonly scene: Scene;
  readonly roomSeed: number;
  readonly luck: number;
  readonly taking: Taking;
}) {
  const sounds = useSounds();
  const [found, setFound] = useState<
    Readonly<Record<string, { readonly items: readonly Item[]; readonly at: number }>>
  >({});

  // the thuds come from the guardians' sound sheet: fetch it while the room is looked at
  useEffect(() => {
    sounds.guardians();
  }, [sounds]);

  const dugAll = scene.spots.every((spot) => found[spot.id]);

  return (
    <div className={styles.wrap}>
      <div
        className={styles.scene}
        style={{
          backgroundImage: `url(${scene.picture})`,
          aspectRatio: `${scene.w} / ${scene.h}`,
        }}
      >
        {scene.spots.map((spot, i) => (
          <Dig
            key={spot.id}
            spot={spot}
            scene={scene}
            onDug={() =>
              setFound((before) => ({
                ...before,
                [spot.id]: {
                  items: searchStash(seeded(roomSeed + 1013 * (i + 1)), spot.stash, luck),
                  at: performance.now(),
                },
              }))
            }
          />
        ))}
      </div>
      {!dugAll && <p className={styles.hint}>{pl.lab.scene.hint}</p>}
      {scene.spots.map((spot) => {
        const what = found[spot.id];
        if (!what) return null;
        return (
          <div key={spot.id} className={styles.found}>
            <h3 className={styles.heading}>{pl.lab.scene.found}</h3>
            <LootPile items={what.items} foundAt={what.at} taking={taking} />
          </div>
        );
      })}
    </div>
  );
}
