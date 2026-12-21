import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  contains,
  emptyBackpack,
  hasRoomFor,
  putIn,
  throwOut,
  usedSlots,
  type Backpack,
} from '../../domain/expedition/backpack';
import { ITEMS, totalValue, type Item } from '../../domain/expedition/items';
import { fieldWidth, lockGold, lockStashes } from '../../domain/expedition/lockRoom';
import {
  agilityBonus,
  MAX_USEFUL_AGILITY,
  roomGold,
  roomLuck,
  type Stars,
  type StashSpot,
} from '../../domain/expedition/rooms';
import { runeStashes } from '../../domain/expedition/runeRoom';
import { slimeStashes } from '../../domain/expedition/slimeRoom';
import { KEY_RARITIES, type KeyRarity } from '../../domain/keys';
import { pl } from '../../i18n/pl';
import { cx } from '../../ui/cx';
import styles from './Expedition.module.css';
import { LockGame } from './LockGame';
import { ItemCard, RARITY_CLASS } from './Loot';
import { RuneGame } from './RuneGame';
import { SlimesGame } from './SlimesGame';
import { StashArea, type Taking } from './Stashes';

/*
 * The test rooms of the expedition prototype, opened from the developer tools: pick a room, read
 * its rules and choose the key that opens it (and agility, where timing counts), play it, search
 * its stashes and pack the backpack by hand, then leave — whenever you like. Nothing from here
 * goes into the game's save. A new room is one more entry in ROOMS.
 */

const BACKPACK_SLOTS = 6;

/** How a room went: its stars, the gold they bring and a line about the result. */
interface RoomOutcome {
  readonly stars: Stars;
  readonly gold: number;
  readonly summary: string;
}

interface PlayProps {
  readonly seed: number;
  readonly keyRarity: KeyRarity;
  readonly agility: number;
  readonly onDone: (outcome: RoomOutcome) => void;
}

type RoomId = 'slimes' | 'lock' | 'runes';

interface TestRoom {
  readonly id: RoomId;
  readonly emoji: string;
  /** Whether agility changes the room (it widens timing windows). */
  readonly usesAgility: boolean;
  readonly stashes: (seed: number) => StashSpot[];
  readonly play: (props: PlayProps) => ReactNode;
}

const ROOMS: readonly TestRoom[] = [
  {
    id: 'slimes',
    emoji: '🦠',
    usesAgility: false,
    stashes: slimeStashes,
    play: ({ seed, keyRarity, onDone }) => (
      <SlimesGame
        seed={seed}
        keyRarity={keyRarity}
        onDone={({ stars, score, best }) =>
          onDone({ stars, gold: roomGold(stars), summary: pl.lab.score(score, best) })
        }
      />
    ),
  },
  {
    id: 'lock',
    emoji: '🔐',
    usesAgility: true,
    stashes: lockStashes,
    play: ({ seed, keyRarity, agility, onDone }) => (
      <LockGame
        seed={seed}
        keyRarity={keyRarity}
        agility={agility}
        onDone={({ stars, misses, perfects }) =>
          onDone({
            stars,
            gold: lockGold(stars, perfects),
            summary: pl.lab.lock.summary(misses, perfects),
          })
        }
      />
    ),
  },
  {
    id: 'runes',
    emoji: '🔮',
    usesAgility: false,
    stashes: runeStashes,
    play: ({ seed, keyRarity, onDone }) => (
      <RuneGame
        seed={seed}
        keyRarity={keyRarity}
        onDone={({ stars, won }) =>
          onDone({ stars, gold: roomGold(stars), summary: pl.lab.runes.summary(won) })
        }
      />
    ),
  },
];

type Stage =
  | { readonly kind: 'pick' }
  | { readonly kind: 'intro' }
  | { readonly kind: 'play' }
  | { readonly kind: 'search'; readonly outcome: RoomOutcome }
  | { readonly kind: 'out'; readonly outcome: RoomOutcome | null };

function freshSeed(): number {
  return Math.floor(Math.random() * 2 ** 31);
}

export function TestRooms({
  open,
  onClose,
}: {
  readonly open: boolean;
  readonly onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [roomId, setRoomId] = useState<RoomId | null>(null);
  const [keyRarity, setKeyRarity] = useState<KeyRarity>('common');
  const [agility, setAgility] = useState(0);
  const [seed, setSeed] = useState(freshSeed);
  const [stage, setStage] = useState<Stage>({ kind: 'pick' });
  const [backpack, setBackpack] = useState<Backpack>(emptyBackpack(BACKPACK_SLOTS));
  const [waiting, setWaiting] = useState<Item | null>(null);
  const room = ROOMS.find((candidate) => candidate.id === roomId) ?? null;

  /** Back to the room's start (or to the choice of rooms), with an empty backpack. */
  const restart = (to: 'pick' | 'intro') => {
    setSeed(freshSeed());
    setStage({ kind: to });
    if (to === 'pick') setRoomId(null);
    setBackpack(emptyBackpack(BACKPACK_SLOTS));
    setWaiting(null);
  };

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) {
      restart('pick');
      element.showModal();
    } else if (!open && element.open) {
      element.close();
    }
  }, [open]);

  // a thing waiting for room goes in as soon as enough was thrown out
  useEffect(() => {
    if (waiting && hasRoomFor(backpack, waiting)) {
      setBackpack(putIn(backpack, waiting));
      setWaiting(null);
    }
  }, [waiting, backpack]);

  const taking: Taking = {
    has: (uid) => contains(backpack, uid),
    take: (item) =>
      hasRoomFor(backpack, item) ? setBackpack(putIn(backpack, item)) : setWaiting(item),
  };

  const leave = () =>
    setStage({ kind: 'out', outcome: stage.kind === 'search' ? stage.outcome : null });
  const texts = room ? pl.lab.rooms[room.id] : null;

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-label={texts?.name ?? pl.lab.title}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      {open && (
        <div className={styles.page}>
          <header className={styles.header}>
            <h2 className={styles.title}>
              {room && texts ? (
                <>
                  <span aria-hidden="true">{room.emoji}</span> {texts.name}
                </>
              ) : (
                pl.lab.title
              )}
            </h2>
            {room && (
              <span className={styles.packCount}>
                <span aria-hidden="true">🎒</span>{' '}
                {pl.lab.backpackButton(usedSlots(backpack), backpack.slots)}
              </span>
            )}
            <button type="button" className={styles.close} onClick={onClose}>
              {pl.lab.close}
            </button>
          </header>

          {(stage.kind === 'pick' || !room || !texts) && (
            <section className={styles.card}>
              <p className={styles.muted}>{pl.lab.pickRoom}</p>
              <div className={styles.roomList}>
                {ROOMS.map((candidate) => (
                  <button
                    key={candidate.id}
                    type="button"
                    className={styles.roomCard}
                    onClick={() => {
                      setRoomId(candidate.id);
                      setStage({ kind: 'intro' });
                    }}
                  >
                    <span className={styles.roomEmoji} aria-hidden="true">
                      {candidate.emoji}
                    </span>
                    <span className={styles.roomText}>
                      <strong>{pl.lab.rooms[candidate.id].name}</strong>
                      <span>{pl.lab.rooms[candidate.id].short}</span>
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {room && texts && stage.kind === 'intro' && (
            <section className={styles.card}>
              <p className={styles.flavor}>{texts.flavor}</p>
              <ul className={styles.rules}>
                {texts.rules.map((rule) => (
                  <li key={rule}>{rule}</li>
                ))}
              </ul>
              <fieldset className={styles.keys}>
                <legend>{pl.lab.whichKey}</legend>
                {KEY_RARITIES.map((rarity) => (
                  <label
                    key={rarity}
                    className={cx(
                      styles.keyOption,
                      RARITY_CLASS[rarity],
                      keyRarity === rarity && styles.keyOn,
                    )}
                  >
                    <input
                      type="radio"
                      name="key"
                      value={rarity}
                      checked={keyRarity === rarity}
                      onChange={() => setKeyRarity(rarity)}
                    />
                    {pl.lab.keys[rarity]}
                  </label>
                ))}
              </fieldset>
              <p className={styles.muted}>{texts.keyHint}</p>
              {room.usesAgility && (
                <label className={styles.agility}>
                  <span>
                    {pl.lab.agility(
                      agility,
                      Math.round(agilityBonus(agility) * 100),
                      Math.round(fieldWidth(keyRarity) * (1 + agilityBonus(agility)) * 100),
                    )}
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={MAX_USEFUL_AGILITY}
                    value={agility}
                    onChange={(event) => setAgility(Number(event.target.value))}
                  />
                </label>
              )}
              <div className={styles.row}>
                <button
                  type="button"
                  className={styles.bigButton}
                  onClick={() => setStage({ kind: 'play' })}
                >
                  {pl.lab.enter}
                </button>
                <button type="button" onClick={() => restart('pick')}>
                  {pl.lab.otherRoom}
                </button>
              </div>
            </section>
          )}

          {room && stage.kind === 'play' && (
            <section className={styles.card}>
              {room.play({
                seed,
                keyRarity,
                agility,
                onDone: (outcome) => setStage({ kind: 'search', outcome }),
              })}
              <button type="button" className={styles.quiet} onClick={leave}>
                {pl.lab.leave}
              </button>
            </section>
          )}

          {room && stage.kind === 'search' && (
            <>
              <section className={styles.card}>
                <p className={styles.stars} aria-label={pl.lab.starsLabel(stage.outcome.stars)}>
                  {pl.lab.stars(stage.outcome.stars)}
                </p>
                <p className={styles.gameStatus}>
                  <span>{stage.outcome.summary}</span>
                  <span>{pl.lab.goldEarned(stage.outcome.gold)}</span>
                </p>
                <h3 className={styles.heading}>{pl.lab.searchHeading}</h3>
                <StashArea
                  stashes={room.stashes(seed)}
                  roomSeed={seed}
                  luck={roomLuck(keyRarity, stage.outcome.stars)}
                  stars={stage.outcome.stars}
                  taking={taking}
                />
                <p className={styles.muted}>{pl.lab.lostOnLeave}</p>
              </section>
              <BackpackPanel
                backpack={backpack}
                waiting={waiting}
                onThrowOut={(uid) => setBackpack(throwOut(backpack, uid))}
                onLeaveWaiting={() => setWaiting(null)}
              />
              <button type="button" className={styles.bigButton} onClick={leave}>
                {pl.lab.leave}
              </button>
            </>
          )}

          {room && stage.kind === 'out' && (
            <section className={styles.card}>
              <h3 className={styles.heading}>{pl.lab.out.title}</h3>
              {backpack.items.length === 0 ? (
                <p className={styles.muted}>{pl.lab.out.nothing}</p>
              ) : (
                <div className={styles.pile}>
                  {backpack.items.map((item) => (
                    <ItemCard key={item.uid} item={item} />
                  ))}
                </div>
              )}
              <p className={styles.gameStatus}>
                <span>{pl.lab.out.value(totalValue(backpack.items))}</span>
                <span>{pl.lab.out.gold(stage.outcome?.gold ?? 0)}</span>
              </p>
              <div className={styles.row}>
                <button type="button" className={styles.bigButton} onClick={() => restart('intro')}>
                  {pl.lab.out.again}
                </button>
                <button type="button" onClick={() => restart('pick')}>
                  {pl.lab.otherRoom}
                </button>
                <button type="button" onClick={onClose}>
                  {pl.lab.close}
                </button>
              </div>
            </section>
          )}
        </div>
      )}
    </dialog>
  );
}

/** The backpack: its places (a big thing fills two), what is in it, and room-making when full. */
function BackpackPanel({
  backpack,
  waiting,
  onThrowOut,
  onLeaveWaiting,
}: {
  readonly backpack: Backpack;
  readonly waiting: Item | null;
  readonly onThrowOut: (uid: string) => void;
  readonly onLeaveWaiting: () => void;
}) {
  const places = backpack.items.flatMap((item) =>
    Array.from({ length: ITEMS[item.id].size }, () => item),
  );
  return (
    <section
      className={cx(styles.card, styles.backpack, waiting && styles.backpackFull)}
      aria-label={pl.lab.backpack.title}
    >
      <h3 className={styles.heading}>
        <span aria-hidden="true">🎒</span> {pl.lab.backpack.title} {usedSlots(backpack)}/
        {backpack.slots}
      </h3>
      <div className={styles.slots} aria-hidden="true">
        {Array.from({ length: backpack.slots }, (_, i) => {
          const item = places[i];
          return (
            <span key={i} className={cx(styles.slot, item && RARITY_CLASS[ITEMS[item.id].rarity])}>
              {item ? ITEMS[item.id].emoji : ''}
            </span>
          );
        })}
      </div>
      {waiting && (
        <div className={styles.fullNote} role="alert">
          <p>{pl.lab.backpack.full(pl.lab.items[waiting.id].name)}</p>
          <button type="button" onClick={onLeaveWaiting}>
            {pl.lab.backpack.leave}
          </button>
        </div>
      )}
      {backpack.items.length === 0 ? (
        <p className={styles.muted}>{pl.lab.backpack.empty}</p>
      ) : (
        <div className={styles.pile}>
          {backpack.items.map((item) => (
            <ItemCard key={item.uid} item={item}>
              <button
                type="button"
                className={styles.dropButton}
                onClick={() => onThrowOut(item.uid)}
              >
                {pl.lab.backpack.drop}
              </button>
            </ItemCard>
          ))}
        </div>
      )}
    </section>
  );
}
