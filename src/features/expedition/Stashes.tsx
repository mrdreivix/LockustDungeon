import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ITEMS,
  revealDelayMs,
  searchStash,
  STASHES,
  type Item,
  type StashKind,
} from '../../domain/expedition/items';
import { seeded } from '../../domain/expedition/random';
import type { StashSpot } from '../../domain/expedition/rooms';
import { pl } from '../../i18n/pl';
import { cx } from '../../ui/cx';
import { useFrameClock } from './clock';
import styles from './Expedition.module.css';
import { HiddenCard, ItemCard } from './Loot';

/*
 * Searching a room: every stash is searched by holding it (a hidden one has to be noticed first,
 * a locked one waits for enough stars), and what it held pops out one thing at a time — a
 * question mark first, the rarer the longer — to be taken into the backpack by hand.
 */

const STASH_EMOJI: Readonly<Record<StashKind, string>> = {
  sack: '👝',
  barrel: '🛢️',
  cabinet: '🗄️',
  chest: '🧰',
  brick: '🧱',
  vault: '🚪',
  niche: '🕳️',
  pack: '🎒',
  crystal: '💎',
  sarcophagus: '⚱️',
  guardianChest: '👑',
  rubble: '🧱',
  crate: '📦',
  junk: '🏺',
  planks: '🪵',
};

export interface Taking {
  /** Whether a thing is already in the backpack. */
  readonly has: (uid: string) => boolean;
  /** Takes a thing (if the backpack is full, the run asks what to throw out). */
  readonly take: (item: Item) => void;
}

/** Found things, shown one after another, each with a button to take it. */
export function LootPile({
  items,
  foundAt,
  taking,
}: { readonly items: readonly Item[]; readonly foundAt: number } & {
  readonly taking: Taking;
}) {
  const revealAt = useMemo(() => {
    let at = foundAt;
    return items.map((item) => (at += revealDelayMs(ITEMS[item.id].rarity)));
  }, [items, foundAt]);
  const allShown = (revealAt.at(-1) ?? 0) <= performance.now();
  // the clock stops once everything is due, so its last tick may still be a moment early: the
  // things are shown by the later of the two times, the same one that stopped it
  const now = Math.max(useFrameClock(!allShown), performance.now());
  return (
    <div className={styles.pile}>
      {items.map((item, i) =>
        now < (revealAt[i] ?? 0) ? (
          <HiddenCard key={item.uid} />
        ) : (
          <ItemCard key={item.uid} item={item}>
            {taking.has(item.uid) ? (
              <span className={styles.taken}>{pl.lab.inBackpack}</span>
            ) : (
              <button type="button" className={styles.takeButton} onClick={() => taking.take(item)}>
                {pl.lab.take}
              </button>
            )}
          </ItemCard>
        ),
      )}
    </div>
  );
}

type StashStage = 'hidden' | 'ready' | 'done';

function Stash({
  kind,
  seed,
  luck,
  locked,
  taking,
}: {
  readonly kind: StashKind;
  readonly seed: number;
  readonly luck: number;
  /** Why it cannot be searched yet (it waits for stars), if so. */
  readonly locked: string | null;
  readonly taking: Taking;
}) {
  const searchMs = STASHES[kind].searchMs;
  const [stage, setStage] = useState<StashStage>(kind === 'brick' ? 'hidden' : 'ready');
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const [found, setFound] = useState<{ items: Item[]; at: number } | null>(null);
  const lastFrame = useRef(0);
  const now = useFrameClock(holding && stage === 'ready');

  useEffect(() => {
    if (!holding || stage !== 'ready') return;
    const delta = lastFrame.current === 0 ? 0 : now - lastFrame.current;
    lastFrame.current = now;
    const next = progress + delta;
    if (next >= searchMs) {
      setHolding(false);
      setStage('done');
      setFound({ items: searchStash(seeded(seed), kind, luck), at: performance.now() });
    } else {
      setProgress(next);
    }
  }, [now, holding, stage, progress, searchMs, seed, kind, luck]);

  const startHolding = () => {
    lastFrame.current = 0;
    setHolding(true);
  };
  const name = pl.lab.stashes[kind];

  return (
    <div className={styles.stash}>
      {stage === 'hidden' ? (
        <button
          type="button"
          className={cx(styles.stashButton, styles.stashHidden)}
          onClick={() => setStage('ready')}
        >
          <span aria-hidden="true">✨</span> {pl.lab.hidden}
        </button>
      ) : locked !== null ? (
        <p className={cx(styles.stashButton, styles.stashLocked)}>
          <span aria-hidden="true">🔒</span> {name} · {locked}
        </p>
      ) : stage === 'ready' ? (
        <button
          type="button"
          className={cx(styles.stashButton, holding && styles.stashSearching)}
          aria-label={`${name}: ${pl.lab.hold}`}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            startHolding();
          }}
          onPointerUp={() => setHolding(false)}
          onPointerCancel={() => setHolding(false)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              if (!holding) startHolding();
            }
          }}
          onContextMenu={(event) => event.preventDefault()}
        >
          <span aria-hidden="true">{STASH_EMOJI[kind]}</span> {name}
          <span className={styles.stashHint}>{holding ? pl.lab.searching : pl.lab.hold}</span>
          <span className={styles.stashProgress} aria-hidden="true">
            <span style={{ width: `${(progress / searchMs) * 100}%` }} />
          </span>
        </button>
      ) : (
        <div>
          <p className={styles.stashName}>
            <span aria-hidden="true">{STASH_EMOJI[kind]}</span> {name} · {pl.lab.searched}
          </p>
          {found && <LootPile items={found.items} foundAt={found.at} taking={taking} />}
        </div>
      )}
    </div>
  );
}

/** All the stashes of a room (some wait for stars). */
export function StashArea({
  stashes,
  roomSeed,
  luck,
  stars,
  taking,
}: {
  readonly stashes: readonly StashSpot[];
  readonly roomSeed: number;
  readonly luck: number;
  readonly stars: number;
  readonly taking: Taking;
}) {
  return (
    <div className={styles.stashes}>
      {stashes.map(({ stash, needsStars }, i) => (
        <Stash
          key={`${stash}-${i}`}
          kind={stash}
          seed={roomSeed + 1009 * (i + 1)}
          luck={luck}
          locked={
            stars >= needsStars
              ? null
              : (pl.lab.lockedBecause[stash] ?? pl.lab.needsStars(needsStars))
          }
          taking={taking}
        />
      ))}
    </div>
  );
}
