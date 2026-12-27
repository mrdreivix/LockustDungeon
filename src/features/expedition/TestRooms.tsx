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
import { NO_EFFECTS, TEST_PURSE, withEffects, type Effects } from '../../domain/expedition/events';
import {
  BASE_STRENGTH,
  eliteFight,
  eliteStashes,
  guardianStashes,
} from '../../domain/expedition/fight';
import { goldRush } from '../../domain/expedition/goldRoom';
import { ITEMS, KEY_LUCK, totalValue, type Item } from '../../domain/expedition/items';
import { fieldWidth, lockGold, lockStashes } from '../../domain/expedition/lockRoom';
import { mirrorStashes } from '../../domain/expedition/mirrorRoom';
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
import { sphinxStashes } from '../../domain/expedition/sphinxRoom';
import { trapStashes } from '../../domain/expedition/trapRoom';
import type { Card } from '../../domain/flashcards';
import { KEY_RARITIES, type KeyRarity } from '../../domain/keys';
import { pl } from '../../i18n/pl';
import { useGameState } from '../../state/react/gameContext';
import { cx } from '../../ui/cx';
import {
  CampfireEvent,
  MerchantEvent,
  ShrineEvent,
  VaultEvent,
  type EventOutcome,
} from './EventRooms';
import styles from './Expedition.module.css';
import { GuardianFight, QuickFightGame } from './FightGame';
import { GolemFight } from './GolemFight';
import { LockGame } from './LockGame';
import { ItemCard, RARITY_CLASS } from './Loot';
import { MirrorsGame } from './MirrorsGame';
import { RuneGame } from './RuneGame';
import { QUARTERMASTER, STOREROOM, type Scene } from './sceneArt';
import { SearchScene } from './SearchScene';
import { GoldRushGame, SlimesGame } from './SlimesGame';
import { SphinxGame } from './SphinxGame';
import { LootPile, StashArea, type Taking } from './Stashes';
import { TrapsGame } from './TrapsGame';

/*
 * The test rooms of the expedition prototype, opened from the developer tools: pick a room, read
 * its rules and choose the key that opens it (and agility or strength, where they count), play
 * it, search its stashes and pack the backpack by hand, then leave — whenever you like. Gold from
 * the rooms goes into a purse, and what the shrine, the merchant and the campfire give lasts
 * while the test rooms stay open, so they can be tried together. Nothing from here goes into the
 * game's save. A new room is one more entry in ROOMS.
 */

const BACKPACK_SLOTS = 6;

/** How a room went. A room without a game has no stars. */
interface RoomOutcome {
  readonly stars: Stars | null;
  readonly gold: number;
  readonly summary: string;
  /** Things found in the room itself (a chest of the vault, a mimic's prize). */
  readonly loot?: readonly Item[];
  /** What the room changes for the rest of the way. */
  readonly effects?: Partial<Effects>;
}

interface PlayProps {
  readonly seed: number;
  readonly keyRarity: KeyRarity;
  /** With the effects already counted in. */
  readonly agility: number;
  readonly strength: number;
  readonly effects: Effects;
  readonly gold: number;
  readonly cards: readonly Card[];
  readonly onBuy: (price: number, gives: Partial<Effects>) => void;
  readonly onDone: (outcome: RoomOutcome) => void;
}

type RoomId =
  | 'slimes'
  | 'lock'
  | 'runes'
  | 'traps'
  | 'mirrors'
  | 'sphinx'
  | 'elite'
  | 'guardian'
  | 'golem'
  | 'goldRush'
  | 'vault'
  | 'storeroom'
  | 'quartermaster'
  | 'shrine'
  | 'merchant'
  | 'campfire';

type RoomGroup = 'challenge' | 'fight' | 'event';

const GROUPS: readonly RoomGroup[] = ['challenge', 'fight', 'event'];

interface TestRoom {
  readonly id: RoomId;
  readonly group: RoomGroup;
  readonly emoji: string;
  /** Whether the key matters (it does wherever there is something to win or find). */
  readonly usesKey: boolean;
  /** Whether agility changes the room (it widens timing windows). */
  readonly usesAgility: boolean;
  /** Whether strength matters (the damage of a click in a fight). */
  readonly usesStrength: boolean;
  readonly stashes: (seed: number) => StashSpot[];
  /** The room's game; a room without one is searched as soon as it is entered. */
  readonly play?: (props: PlayProps) => ReactNode;
  /** A painted room with things on it to dig through (searched instead of plain stashes). */
  readonly scene?: Scene;
}

const NO_STASHES = (): StashSpot[] => [];

/** An event's outcome as a room's: no stars, no gold of its own. */
const asRoom = (outcome: EventOutcome): RoomOutcome => ({ ...outcome, stars: null, gold: 0 });

const ROOMS: readonly TestRoom[] = [
  {
    id: 'slimes',
    group: 'challenge',
    emoji: '🦠',
    usesKey: true,
    usesAgility: false,
    usesStrength: false,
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
    group: 'challenge',
    emoji: '🔐',
    usesKey: true,
    usesAgility: true,
    usesStrength: false,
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
    group: 'challenge',
    emoji: '🔮',
    usesKey: true,
    usesAgility: false,
    usesStrength: false,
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
  {
    id: 'traps',
    group: 'challenge',
    emoji: '🗡️',
    usesKey: true,
    usesAgility: true,
    usesStrength: false,
    stashes: trapStashes,
    play: ({ seed, keyRarity, agility, onDone }) => (
      <TrapsGame
        seed={seed}
        keyRarity={keyRarity}
        agility={agility}
        onDone={({ stars, hits, passed }) =>
          onDone({ stars, gold: roomGold(stars), summary: pl.lab.traps.summary(hits, passed) })
        }
      />
    ),
  },
  {
    id: 'mirrors',
    group: 'challenge',
    emoji: '🪞',
    usesKey: true,
    usesAgility: false,
    usesStrength: false,
    stashes: mirrorStashes,
    play: ({ seed, keyRarity, onDone }) => (
      <MirrorsGame
        seed={seed}
        keyRarity={keyRarity}
        onDone={({ stars, solved, seconds, hints }) =>
          onDone({
            stars,
            gold: roomGold(stars),
            summary: solved ? pl.lab.mirrors.summary(seconds, hints) : pl.lab.mirrors.unsolved,
          })
        }
      />
    ),
  },
  {
    id: 'sphinx',
    group: 'challenge',
    emoji: '🦁',
    usesKey: true,
    usesAgility: false,
    usesStrength: false,
    stashes: sphinxStashes,
    play: ({ seed, keyRarity, cards, onDone }) => (
      <SphinxGame
        seed={seed}
        keyRarity={keyRarity}
        cards={cards}
        onDone={({ stars, right, asked }) =>
          onDone({ stars, gold: roomGold(stars), summary: pl.lab.sphinx.summary(right, asked) })
        }
      />
    ),
  },
  {
    id: 'elite',
    group: 'fight',
    emoji: '👹',
    usesKey: true,
    usesAgility: false,
    usesStrength: true,
    stashes: eliteStashes,
    play: ({ keyRarity, strength, effects, onDone }) => (
      <QuickFightGame
        fight={eliteFight(keyRarity)}
        emoji="👹"
        name={pl.lab.rooms.elite.name}
        strength={strength}
        comboMs={effects.comboMs}
        onDone={({ won, stars, seconds }) =>
          onDone({
            stars,
            gold: won ? roomGold(stars) + 10 : 0,
            summary: won ? pl.lab.fight.wonIn(seconds) : pl.lab.fight.lost,
          })
        }
      />
    ),
  },
  {
    id: 'guardian',
    group: 'fight',
    emoji: '🐲',
    usesKey: true,
    usesAgility: true,
    usesStrength: true,
    stashes: guardianStashes,
    play: ({ seed, keyRarity, strength, agility, effects, onDone }) => (
      <GuardianFight
        seed={seed}
        keyRarity={keyRarity}
        strength={strength}
        agility={agility}
        comboMs={effects.comboMs}
        onDone={({ won, stars, seconds }) =>
          onDone({
            stars,
            gold: won ? ([0, 25, 35, 50][stars] ?? 25) : 0,
            summary: won ? pl.lab.fight.wonIn(seconds) : pl.lab.fight.guardianLeft,
          })
        }
      />
    ),
  },
  {
    id: 'golem',
    group: 'fight',
    emoji: '🛡️',
    usesKey: true,
    usesAgility: true,
    usesStrength: true,
    stashes: guardianStashes,
    play: ({ seed, strength, agility, effects, onDone }) => (
      <GolemFight
        seed={seed}
        strength={strength}
        agility={agility}
        comboMs={effects.comboMs}
        onDone={({ stars, gold, levelsWon }) =>
          onDone({ stars, gold, summary: pl.lab.golem.summary(levelsWon) })
        }
      />
    ),
  },
  {
    id: 'goldRush',
    group: 'event',
    emoji: '🪙',
    usesKey: true,
    usesAgility: false,
    usesStrength: false,
    stashes: NO_STASHES,
    play: ({ seed, keyRarity, onDone }) => (
      <GoldRushGame
        seed={seed}
        keyRarity={keyRarity}
        onDone={({ score, best }) => {
          const { gold, stars } = goldRush(score, best);
          onDone({ stars, gold, summary: pl.lab.goldRush.summary(gold, best) });
        }}
      />
    ),
  },
  {
    id: 'vault',
    group: 'event',
    emoji: '🧰',
    usesKey: true,
    usesAgility: false,
    usesStrength: true,
    stashes: NO_STASHES,
    play: ({ seed, keyRarity, strength, effects, onDone }) => (
      <VaultEvent
        seed={seed}
        keyRarity={keyRarity}
        luck={KEY_LUCK[keyRarity] * effects.luck}
        strength={strength}
        comboMs={effects.comboMs}
        onDone={(outcome) => onDone(asRoom(outcome))}
      />
    ),
  },
  {
    id: 'storeroom',
    group: 'event',
    emoji: '🧱',
    usesKey: true,
    usesAgility: false,
    usesStrength: false,
    stashes: NO_STASHES,
    scene: STOREROOM,
  },
  {
    id: 'quartermaster',
    group: 'event',
    emoji: '🛢️',
    usesKey: true,
    usesAgility: false,
    usesStrength: false,
    stashes: NO_STASHES,
    scene: QUARTERMASTER,
  },
  {
    id: 'shrine',
    group: 'event',
    emoji: '⛩️',
    usesKey: false,
    usesAgility: false,
    usesStrength: false,
    stashes: NO_STASHES,
    play: ({ seed, onDone }) => (
      <ShrineEvent seed={seed} onDone={(outcome) => onDone(asRoom(outcome))} />
    ),
  },
  {
    id: 'merchant',
    group: 'event',
    emoji: '🧙',
    usesKey: false,
    usesAgility: false,
    usesStrength: false,
    stashes: NO_STASHES,
    play: ({ gold, onBuy, onDone }) => (
      <MerchantEvent gold={gold} onBuy={onBuy} onDone={(outcome) => onDone(asRoom(outcome))} />
    ),
  },
  {
    id: 'campfire',
    group: 'event',
    emoji: '🔥',
    usesKey: false,
    usesAgility: false,
    usesStrength: false,
    stashes: () => [{ stash: 'sack', needsStars: 0 }],
    play: ({ onDone }) => <CampfireEvent onDone={(outcome) => onDone(asRoom(outcome))} />,
  },
];

type Stage =
  | { readonly kind: 'pick' }
  | { readonly kind: 'intro' }
  | { readonly kind: 'play' }
  | { readonly kind: 'search'; readonly outcome: RoomOutcome; readonly at: number }
  | { readonly kind: 'out'; readonly outcome: RoomOutcome | null };

function freshSeed(): number {
  return Math.floor(Math.random() * 2 ** 31);
}

/** The effects in force, as short labels. */
function effectLabels(effects: Effects): string[] {
  const labels: string[] = [];
  if (effects.strength !== 1)
    labels.push(pl.lab.effects.strength(Math.round((effects.strength - 1) * 100)));
  if (effects.agility !== 0) labels.push(pl.lab.effects.agility(effects.agility));
  if (effects.luck !== 1) labels.push(pl.lab.effects.luck(Math.round((effects.luck - 1) * 100)));
  if (effects.backpack !== 0) labels.push(pl.lab.effects.backpack(effects.backpack));
  if (effects.comboMs !== 0) labels.push(pl.lab.effects.combo(effects.comboMs / 1000));
  if (effects.torchMs !== 0) labels.push(pl.lab.effects.torch(Math.round(effects.torchMs / 1000)));
  return labels;
}

export function TestRooms({
  open,
  onClose,
}: {
  readonly open: boolean;
  readonly onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const cards = useGameState((state) => state.book.flashcards.cards);
  const [roomId, setRoomId] = useState<RoomId | null>(null);
  const [keyRarity, setKeyRarity] = useState<KeyRarity>('common');
  const [agility, setAgility] = useState(0);
  const [strength, setStrength] = useState(BASE_STRENGTH);
  const [seed, setSeed] = useState(freshSeed);
  const [stage, setStage] = useState<Stage>({ kind: 'pick' });
  const [purse, setPurse] = useState(TEST_PURSE);
  const [effects, setEffects] = useState<Effects>(NO_EFFECTS);
  const [backpack, setBackpack] = useState<Backpack>(emptyBackpack(BACKPACK_SLOTS));
  const [waiting, setWaiting] = useState<Item | null>(null);
  const room = ROOMS.find((candidate) => candidate.id === roomId) ?? null;
  const slots = BACKPACK_SLOTS + effects.backpack;

  /** Back to the room's start (or to the choice of rooms), with an empty backpack. */
  const restart = (to: 'pick' | 'intro') => {
    setSeed(freshSeed());
    setStage({ kind: to });
    if (to === 'pick') setRoomId(null);
    setBackpack(emptyBackpack(slots));
    setWaiting(null);
  };

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) {
      // a new test session: a fresh purse, no effects
      setPurse(TEST_PURSE);
      setEffects(NO_EFFECTS);
      setRoomId(null);
      setSeed(freshSeed());
      setStage({ kind: 'pick' });
      setBackpack(emptyBackpack(BACKPACK_SLOTS));
      setWaiting(null);
      element.showModal();
    } else if (!open && element.open) {
      element.close();
    }
  }, [open]);

  // more places as soon as an effect gives them
  useEffect(() => {
    if (backpack.slots < slots) setBackpack({ ...backpack, slots });
  }, [slots, backpack]);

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

  const finishRoom = (outcome: RoomOutcome) => {
    setPurse((before) => before + outcome.gold);
    if (outcome.effects) setEffects((before) => withEffects(before, outcome.effects ?? {}));
    const somethingToSearch =
      (room?.stashes(seed).length ?? 0) > 0 ||
      (outcome.loot?.length ?? 0) > 0 ||
      room?.scene !== undefined;
    setStage(
      somethingToSearch
        ? { kind: 'search', outcome, at: performance.now() }
        : { kind: 'out', outcome },
    );
  };

  const leave = () =>
    setStage({ kind: 'out', outcome: stage.kind === 'search' ? stage.outcome : null });
  const texts = room ? pl.lab.rooms[room.id] : null;
  const playAgility = agility + effects.agility;
  const playStrength = Math.round(strength * effects.strength);
  const labels = effectLabels(effects);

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
            {room &&
              stage.kind !== 'pick' &&
              (room.stashes(seed).length > 0 || room.id === 'vault' || room.scene) && (
                <span className={styles.packCount}>
                  <span aria-hidden="true">🎒</span>{' '}
                  {pl.lab.backpackButton(usedSlots(backpack), backpack.slots)}
                </span>
              )}
            <button type="button" className={styles.close} onClick={onClose}>
              {pl.lab.close}
            </button>
          </header>
          <div className={styles.session} aria-label={pl.lab.session.label}>
            <span className={styles.purse}>{pl.lab.session.purse(purse)}</span>
            {labels.map((label) => (
              <span key={label} className={styles.effect}>
                {label}
              </span>
            ))}
          </div>

          {(stage.kind === 'pick' || !room || !texts) && (
            <section className={styles.card}>
              <p className={styles.muted}>{pl.lab.pickRoom}</p>
              {GROUPS.map((group) => (
                <div key={group} className={styles.roomGroup}>
                  <h3 className={styles.heading}>{pl.lab.groups[group]}</h3>
                  <div className={styles.roomList}>
                    {ROOMS.filter((candidate) => candidate.group === group).map((candidate) => (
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
                </div>
              ))}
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
              {room.usesKey && (
                <>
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
                </>
              )}
              {room.usesAgility && (
                <label className={styles.agility}>
                  <span>
                    {room.id === 'lock'
                      ? pl.lab.agility(
                          playAgility,
                          Math.round(agilityBonus(playAgility) * 100),
                          Math.round(fieldWidth(keyRarity) * (1 + agilityBonus(playAgility)) * 100),
                        )
                      : pl.lab.agilityWindows(
                          playAgility,
                          Math.round(agilityBonus(playAgility) * 100),
                        )}
                    {effects.agility > 0 && ` ${pl.lab.fromEffects(`+${effects.agility}`)}`}
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={MAX_USEFUL_AGILITY}
                    value={agility}
                    aria-label={pl.lab.agilityLabel}
                    onChange={(event) => setAgility(Number(event.target.value))}
                  />
                </label>
              )}
              {room.usesStrength && (
                <label className={styles.agility}>
                  <span>
                    {pl.lab.strength(playStrength)}
                    {effects.strength !== 1 &&
                      ` ${pl.lab.fromEffects(`+${Math.round((effects.strength - 1) * 100)}%`)}`}
                  </span>
                  <input
                    type="range"
                    min={5}
                    max={30}
                    value={strength}
                    aria-label={pl.lab.strengthLabel}
                    onChange={(event) => setStrength(Number(event.target.value))}
                  />
                </label>
              )}
              <div className={styles.row}>
                <button
                  type="button"
                  className={styles.bigButton}
                  onClick={() =>
                    // a room with nothing to play is searched at once
                    room.play
                      ? setStage({ kind: 'play' })
                      : finishRoom({ stars: null, gold: 0, summary: '' })
                  }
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
              {room.play?.({
                seed,
                keyRarity,
                agility: playAgility,
                strength: playStrength,
                effects,
                gold: purse,
                cards,
                onBuy: (price, gives) => {
                  setPurse((before) => before - price);
                  setEffects((before) => withEffects(before, gives));
                },
                onDone: finishRoom,
              })}
              <button type="button" className={styles.quiet} onClick={leave}>
                {pl.lab.leave}
              </button>
            </section>
          )}

          {room && stage.kind === 'search' && (
            <>
              <section className={styles.card}>
                {stage.outcome.stars !== null && (
                  <p className={styles.stars} aria-label={pl.lab.starsLabel(stage.outcome.stars)}>
                    {pl.lab.stars(stage.outcome.stars)}
                  </p>
                )}
                {(stage.outcome.summary !== '' || stage.outcome.gold > 0) && (
                  <p className={styles.gameStatus}>
                    <span>{stage.outcome.summary}</span>
                    {stage.outcome.gold > 0 && <span>{pl.lab.goldEarned(stage.outcome.gold)}</span>}
                  </p>
                )}
                {stage.outcome.loot && stage.outcome.loot.length > 0 && (
                  <>
                    <h3 className={styles.heading}>{pl.lab.foundHere}</h3>
                    <LootPile items={stage.outcome.loot} foundAt={stage.at} taking={taking} />
                  </>
                )}
                {room.scene && (
                  <SearchScene
                    scene={room.scene}
                    roomSeed={seed}
                    luck={roomLuck(keyRarity, stage.outcome.stars ?? 0) * effects.luck}
                    taking={taking}
                  />
                )}
                {room.stashes(seed).length > 0 && (
                  <>
                    <h3 className={styles.heading}>{pl.lab.searchHeading}</h3>
                    <StashArea
                      stashes={room.stashes(seed)}
                      roomSeed={seed}
                      luck={roomLuck(keyRarity, stage.outcome.stars ?? 0) * effects.luck}
                      stars={stage.outcome.stars ?? 3}
                      taking={taking}
                    />
                  </>
                )}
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
              {stage.outcome && stage.outcome.stars === null && stage.outcome.summary !== '' && (
                <p>{stage.outcome.summary}</p>
              )}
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
              {stage.outcome?.effects && <p className={styles.muted}>{pl.lab.out.effectsLast}</p>}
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
