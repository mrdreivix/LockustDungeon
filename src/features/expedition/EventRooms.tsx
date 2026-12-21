import { useMemo, useState } from 'react';
import {
  BLESSINGS,
  CAMPFIRE,
  CAMPFIRE_IDS,
  mimicPrize,
  shrineOffer,
  vaultChests,
  WARE_IDS,
  WARES,
  type BlessingId,
  type CampfireId,
  type Effects,
  type WareId,
} from '../../domain/expedition/events';
import { MIMIC_FIGHT } from '../../domain/expedition/fight';
import type { Item } from '../../domain/expedition/items';
import type { KeyRarity } from '../../domain/keys';
import { pl } from '../../i18n/pl';
import { cx } from '../../ui/cx';
import styles from './Expedition.module.css';
import { QuickFightGame } from './FightGame';
import { ItemCard } from './Loot';

/*
 * Rooms without a game: a vault of three chests (one of them may bite), a shrine with blessings,
 * a merchant, a campfire. They give no stars; what they change lasts the rest of the way.
 */

export interface EventOutcome {
  readonly summary: string;
  readonly loot?: readonly Item[];
  readonly effects?: Partial<Effects>;
}

/** Three chests, one to open — and now and then a mimic in one of them, beaten for a better prize. */
export function VaultEvent({
  seed,
  keyRarity,
  luck,
  strength,
  comboMs,
  onDone,
}: {
  readonly seed: number;
  readonly keyRarity: KeyRarity;
  readonly luck: number;
  readonly strength: number;
  readonly comboMs: number;
  readonly onDone: (outcome: EventOutcome) => void;
}) {
  const chests = useMemo(() => vaultChests(seed, keyRarity, luck), [seed, keyRarity, luck]);
  const [picked, setPicked] = useState<number | null>(null);
  const [fight, setFight] = useState<'on' | 'won' | 'lost' | null>(null);
  const chosen = picked === null ? undefined : chests[picked];

  if (chosen?.mimic && fight === 'on') {
    return (
      <div className={styles.game}>
        <p className={cx(styles.flashLine, styles.flashBad)}>{pl.lab.vault.mimic}</p>
        <QuickFightGame
          fight={MIMIC_FIGHT}
          emoji="🧰"
          name={pl.lab.vault.mimicName}
          strength={strength}
          comboMs={comboMs}
          onDone={({ won }) => setFight(won ? 'won' : 'lost')}
        />
      </div>
    );
  }

  const finish = () => {
    if (picked === null || !chosen) return;
    if (chosen.mimic) {
      onDone(
        fight === 'won'
          ? { summary: pl.lab.vault.mimicWon, loot: mimicPrize(seed, luck) }
          : { summary: pl.lab.vault.mimicLost },
      );
    } else {
      onDone({ summary: pl.lab.vault.opened(picked + 1), loot: chosen.items });
    }
  };

  return (
    <div className={styles.game}>
      <div className={styles.choices}>
        {chests.map((chest, i) => (
          <button
            key={i}
            type="button"
            className={cx(styles.choice, picked === i && styles.choiceOn)}
            disabled={picked !== null}
            onClick={() => {
              setPicked(i);
              if (chest.mimic) setFight('on');
            }}
          >
            <span className={styles.choicePicture} aria-hidden="true">
              {picked !== null && chest.mimic ? '👅' : '🧰'}
            </span>
            <strong>{pl.lab.vault.chest(i + 1)}</strong>
            <span>
              {picked === null ? pl.lab.vault.open : picked === i ? pl.lab.vault.yours : ''}
            </span>
          </button>
        ))}
      </div>
      {picked !== null && fight !== 'on' && (
        <>
          <p
            className={cx(
              styles.flashLine,
              fight === 'won' && styles.flashGood,
              fight === 'lost' && styles.flashBad,
            )}
          >
            {fight === 'won'
              ? pl.lab.vault.mimicWon
              : fight === 'lost'
                ? pl.lab.vault.mimicLost
                : pl.lab.vault.peek}
          </p>
          <p className={styles.muted}>{pl.lab.vault.others}</p>
          <div className={styles.pile}>
            {chests.map((chest, i) =>
              i === picked ? null : chest.mimic ? (
                <p key={i} className={styles.muted}>
                  🧰 {pl.lab.vault.chest(i + 1)}: {pl.lab.vault.mimicInside}
                </p>
              ) : (
                chest.items.map((item) => <ItemCard key={item.uid} item={item} />)
              ),
            )}
          </div>
          <button type="button" className={styles.bigButton} onClick={finish}>
            {pl.lab.vault.take}
          </button>
        </>
      )}
    </div>
  );
}

/** Three blessings, one to take for the rest of the way. */
export function ShrineEvent({
  seed,
  onDone,
}: {
  readonly seed: number;
  readonly onDone: (outcome: EventOutcome) => void;
}) {
  const offered = useMemo(() => shrineOffer(seed), [seed]);
  return (
    <div className={styles.choices}>
      {offered.map((blessing: BlessingId) => (
        <button
          key={blessing}
          type="button"
          className={styles.choice}
          onClick={() =>
            onDone({
              summary: pl.lab.shrine.taken(pl.lab.blessings[blessing].name),
              effects: BLESSINGS[blessing],
            })
          }
        >
          <span className={styles.choicePicture} aria-hidden="true">
            {pl.lab.blessings[blessing].emoji}
          </span>
          <strong>{pl.lab.blessings[blessing].name}</strong>
          <span>{pl.lab.blessings[blessing].effect}</span>
          <span className={styles.choiceAction}>{pl.lab.shrine.take}</span>
        </button>
      ))}
    </div>
  );
}

/** The merchant: goods for gold, as many as the purse pays for. */
export function MerchantEvent({
  gold,
  onBuy,
  onDone,
}: {
  readonly gold: number;
  readonly onBuy: (price: number, gives: Partial<Effects>) => void;
  readonly onDone: (outcome: EventOutcome) => void;
}) {
  const [bought, setBought] = useState<readonly WareId[]>([]);
  return (
    <div className={styles.game}>
      <p className={styles.gameStatus}>
        <span>{pl.lab.merchant.purse(gold)}</span>
      </p>
      <div className={styles.choices}>
        {WARE_IDS.map((ware) => {
          const { price, gives } = WARES[ware];
          const has = bought.includes(ware);
          return (
            <button
              key={ware}
              type="button"
              className={cx(styles.choice, has && styles.choiceOn)}
              disabled={has || gold < price}
              onClick={() => {
                onBuy(price, gives);
                setBought([...bought, ware]);
              }}
            >
              <span className={styles.choicePicture} aria-hidden="true">
                {pl.lab.wares[ware].emoji}
              </span>
              <strong>{pl.lab.wares[ware].name}</strong>
              <span>{pl.lab.wares[ware].effect}</span>
              <span className={styles.choiceAction}>
                {has
                  ? pl.lab.merchant.bought
                  : gold < price
                    ? pl.lab.merchant.tooDear(price)
                    : pl.lab.merchant.buy(price)}
              </span>
            </button>
          );
        })}
      </div>
      <button
        type="button"
        className={styles.bigButton}
        onClick={() =>
          onDone({
            summary:
              bought.length === 0
                ? pl.lab.merchant.nothing
                : pl.lab.merchant.summary(bought.map((ware) => pl.lab.wares[ware].name).join(', ')),
          })
        }
      >
        {pl.lab.merchant.leave}
      </button>
    </div>
  );
}

/** A rest by the fire: more torch, or a sharper weapon. */
export function CampfireEvent({ onDone }: { readonly onDone: (outcome: EventOutcome) => void }) {
  return (
    <div className={styles.choices}>
      {CAMPFIRE_IDS.map((option: CampfireId) => (
        <button
          key={option}
          type="button"
          className={styles.choice}
          onClick={() =>
            onDone({
              summary: pl.lab.campfire.chose(pl.lab.campfire[option].name),
              effects: CAMPFIRE[option],
            })
          }
        >
          <span className={styles.choicePicture} aria-hidden="true">
            {pl.lab.campfire[option].emoji}
          </span>
          <strong>{pl.lab.campfire[option].name}</strong>
          <span>{pl.lab.campfire[option].effect}</span>
        </button>
      ))}
    </div>
  );
}
