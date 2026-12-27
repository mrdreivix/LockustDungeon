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
import { DIG_LOOKS, DUST, type ChipArt, type DigSpot, type Scene } from './sceneArt';
import styles from './SearchScene.module.css';
import { LootPile, type Taking } from './Stashes';

/*
 * A painted room to search: the room's picture with things on it to dig through. Every tap on one
 * (a pile of bricks or planks, an old crate or barrel, a heap of junk) raises a puff of dust with
 * sand trickling, sends its bits flying (stone chips, splinters, staves, shards) and thuds on stone
 * or knocks on wood; every few taps a layer comes off, and the thing turns into the next, smaller
 * picture while the dust is thickest. Dug out, it glints and shows what lay under it, to be taken
 * into the backpack. More things to dig through, in more rooms, are entries in sceneArt.ts.
 */

/**
 * The puff of dust plays this long; the pile swaps when it is thickest (its fourth frame), seen
 * through the dust.
 */
const DUST_MS = 720;
const SWAP_MS = 240;
/** Taps closer than this to the last one do nothing (quick digging, but no storm of dust). */
const TAP_GAP_MS = 140;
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

function chipsOf(
  arts: readonly ChipArt[],
  [least, most]: readonly [number, number],
  count: number,
): Chip[] {
  return Array.from({ length: count }, (_, i) => {
    const art = arts[Math.floor(Math.random() * arts.length)];
    const side = i % 2 === 0 ? -1 : 1;
    return {
      url: art?.url ?? '',
      dx: side * randomIn(1.5, 5),
      dy: -randomIn(2.5, 5.5),
      turn: side * randomIn(120, 300),
      size: randomIn(least, most),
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
  /** Taps to dig it out: every layer takes a few. */
  const allTaps = last * look.tapsPerStage;
  const [stage, setStage] = useState(0);
  const [puffs, setPuffs] = useState<Puff[]>([]);
  const [glint, setGlint] = useState(false);
  /** The taps so far (ahead of the picture, which swaps under the dust). */
  const taps = useRef(0);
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
    if (taps.current >= allTaps || now - lastTap.current < TAP_GAP_MS) return;
    lastTap.current = now;
    taps.current += 1;
    // every few taps a layer comes off; the ones between only knock dust and chips loose
    const layerOff = taps.current % look.tapsPerStage === 0;
    const layer = Math.floor(taps.current / look.tapsPerStage);
    const id = nextPuff++;
    setPuffs((before) => [
      ...before,
      { id, chips: chipsOf(look.chips, look.chipSize, layerOff ? 5 : 3) },
    ]);
    // the pile gives under the blow (more when a layer comes off)
    const give = layerOff ? 1 : 0.5;
    body.current?.animate(
      [
        { transform: 'scale(1, 1)' },
        { transform: `scale(${1 + 0.05 * give}, ${1 - 0.07 * give})`, offset: 0.35 },
        { transform: 'scale(1, 1)' },
      ],
      { duration: 240, easing: 'ease-out' },
    );
    // sand trickles down with every puff of dust; a thud on stone or a knock on wood (deeper and
    // louder as a layer goes), and stones or pots crumbling as a layer goes
    const digging = sounds.digging();
    digging?.play('sand', { volume: 0.9, rate: randomIn(0.92, 1.1) });
    if (look.knock === 'wood') {
      digging?.play('wood', {
        volume: layerOff ? 0.95 : 0.6,
        rate: layerOff ? randomIn(0.84, 0.92) : randomIn(0.96, 1.08),
      });
    } else {
      sounds
        .guardians()
        ?.play('crit', { volume: layerOff ? 0.32 : 0.18, rate: randomIn(0.46, 0.54) });
    }
    if (layerOff && look.crumble) {
      sounds.guardians()?.play('ice', { volume: 0.15, rate: randomIn(0.52, 0.6) });
    }
    if (layerOff) {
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
    }
    later(Math.max(DUST_MS, CHIP_MS), () =>
      setPuffs((before) => before.filter((puff) => puff.id !== id)),
    );
  };

  const dug = stage >= last;
  /** Layers still on it, as the taps have it. */
  const layersLeft = last - Math.floor(taps.current / look.tapsPerStage);
  const name = pl.lab.stashes[spot.stash];
  const words = pl.lab.scene.looks[spot.look];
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
      aria-label={
        dug ? pl.lab.scene.dug(name, words.done) : pl.lab.scene.dig(name, words.verb, layersLeft)
      }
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
      {/* all the puffs in one see-through layer: quick taps pile puffs up, but the thing still
          shows through them as much as through one */}
      <span className={styles.dustLayer} aria-hidden="true">
        {puffs.map((puff) => (
          <span
            key={puff.id}
            className={styles.dust}
            style={{
              backgroundImage: `url(${DUST.url})`,
              aspectRatio: `${DUST.w} / ${DUST.h}`,
              animationDuration: `${DUST_MS}ms`,
            }}
          />
        ))}
      </span>
      {puffs.map((puff) => (
        <span key={puff.id} className={styles.puff} aria-hidden="true">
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

  // the thuds come from the guardians' sound sheet, the sand and the knocks on wood from their
  // own: fetch them while the room is looked at
  useEffect(() => {
    sounds.guardians();
    sounds.digging();
  }, [sounds]);

  const dugAll = scene.spots.every((spot) => found[spot.id]);

  return (
    <div className={styles.wrap}>
      <div
        className={styles.scene}
        style={{
          backgroundImage: `url(${scene.picture})`,
          aspectRatio: `${scene.w} / ${scene.h}`,
          ['--thing-tint' as string]: scene.tint,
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
      {!dugAll && (
        <p className={styles.hint}>
          {pl.lab.scene.hint(scene.spots.map((spot) => pl.lab.scene.looks[spot.look].tap))}
        </p>
      )}
      {scene.spots.map((spot) => {
        const what = found[spot.id];
        if (!what) return null;
        return (
          <div key={spot.id} className={styles.found}>
            <h3 className={styles.heading}>{pl.lab.scene.looks[spot.look].found}</h3>
            <LootPile items={what.items} foundAt={what.at} taking={taking} />
          </div>
        );
      })}
    </div>
  );
}
