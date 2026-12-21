import { useEffect, useRef, useState } from 'react';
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
import { roomGold, roomLuck, roomStashes } from '../../domain/expedition/slimeRoom';
import { KEY_RARITIES, type KeyRarity } from '../../domain/keys';
import { pl } from '../../i18n/pl';
import { cx } from '../../ui/cx';
import styles from './Expedition.module.css';
import { ItemCard, RARITY_CLASS } from './Loot';
import { SlimesGame, type SlimesResult } from './SlimesGame';
import { StashArea, type Taking } from './Stashes';

/*
 * The first room of the expedition prototype, opened from the developer tools: the slime room.
 * In: the rules and which key it is played with. Then twenty seconds of slimes, then the room's
 * stashes to search and a backpack to pack by hand, then out — with whatever was taken. The room
 * can be left at any moment. Nothing from here goes into the game's save.
 */

const BACKPACK_SLOTS = 6;

type Stage =
  | { readonly kind: 'intro' }
  | { readonly kind: 'play' }
  | { readonly kind: 'search'; readonly result: SlimesResult }
  | { readonly kind: 'out'; readonly result: SlimesResult | null };

function freshSeed(): number {
  return Math.floor(Math.random() * 2 ** 31);
}

export function SlimeRoom({
  open,
  onClose,
}: {
  readonly open: boolean;
  readonly onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [keyRarity, setKeyRarity] = useState<KeyRarity>('common');
  const [seed, setSeed] = useState(freshSeed);
  const [stage, setStage] = useState<Stage>({ kind: 'intro' });
  const [backpack, setBackpack] = useState<Backpack>(emptyBackpack(BACKPACK_SLOTS));
  const [waiting, setWaiting] = useState<Item | null>(null);

  const restart = () => {
    setSeed(freshSeed());
    setStage({ kind: 'intro' });
    setBackpack(emptyBackpack(BACKPACK_SLOTS));
    setWaiting(null);
  };

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) {
      restart();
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
    setStage({ kind: 'out', result: stage.kind === 'search' ? stage.result : null });

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-label={pl.lab.rooms.slimes.name}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      {open && (
        <div className={styles.page}>
          <header className={styles.header}>
            <h2 className={styles.title}>
              <span aria-hidden="true">🦠</span> {pl.lab.rooms.slimes.name}
            </h2>
            <span className={styles.packCount}>
              <span aria-hidden="true">🎒</span>{' '}
              {pl.lab.backpackButton(usedSlots(backpack), backpack.slots)}
            </span>
            <button type="button" className={styles.close} onClick={onClose}>
              {pl.lab.close}
            </button>
          </header>

          {stage.kind === 'intro' && (
            <section className={styles.card}>
              <p className={styles.flavor}>{pl.lab.rooms.slimes.flavor}</p>
              <ul className={styles.rules}>
                {pl.lab.rooms.slimes.rules.map((rule) => (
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
              <p className={styles.muted}>{pl.lab.keyHint}</p>
              <div className={styles.row}>
                <button
                  type="button"
                  className={styles.bigButton}
                  onClick={() => setStage({ kind: 'play' })}
                >
                  {pl.lab.enter}
                </button>
                <button type="button" onClick={onClose}>
                  {pl.lab.leave}
                </button>
              </div>
            </section>
          )}

          {stage.kind === 'play' && (
            <section className={styles.card}>
              <SlimesGame
                seed={seed}
                keyRarity={keyRarity}
                onDone={(result) => setStage({ kind: 'search', result })}
              />
              <button type="button" className={styles.quiet} onClick={leave}>
                {pl.lab.leave}
              </button>
            </section>
          )}

          {stage.kind === 'search' && (
            <>
              <section className={styles.card}>
                <p className={styles.stars} aria-label={pl.lab.starsLabel(stage.result.stars)}>
                  {pl.lab.stars(stage.result.stars)}
                </p>
                <p className={styles.gameStatus}>
                  <span>{pl.lab.score(stage.result.score, stage.result.best)}</span>
                  <span>{pl.lab.goldEarned(roomGold(stage.result.stars))}</span>
                </p>
                <h3 className={styles.heading}>{pl.lab.searchHeading}</h3>
                <StashArea
                  stashes={roomStashes(seed)}
                  roomSeed={seed}
                  luck={roomLuck(keyRarity, stage.result.stars)}
                  stars={stage.result.stars}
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

          {stage.kind === 'out' && (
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
                <span>{pl.lab.out.gold(stage.result ? roomGold(stage.result.stars) : 0)}</span>
              </p>
              <div className={styles.row}>
                <button type="button" className={styles.bigButton} onClick={restart}>
                  {pl.lab.out.again}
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
