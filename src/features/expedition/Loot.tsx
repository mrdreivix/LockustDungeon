import type { ReactNode } from 'react';
import { ITEMS, type Item, type Rarity } from '../../domain/expedition/items';
import { pl } from '../../i18n/pl';
import { cx } from '../../ui/cx';
import styles from './Expedition.module.css';

export const RARITY_CLASS: Readonly<Record<Rarity, string | undefined>> = {
  common: styles.common,
  rare: styles.rare,
  epic: styles.epic,
  legendary: styles.legendary,
};

/** A found thing: its picture in a frame of its rarity's colour, name, rarity and a line about it. */
export function ItemCard({
  item,
  children,
}: {
  readonly item: Item;
  readonly children?: ReactNode;
}) {
  const def = ITEMS[item.id];
  return (
    <div className={cx(styles.item, RARITY_CLASS[def.rarity])}>
      <span className={styles.itemPicture} aria-hidden="true">
        {def.emoji}
      </span>
      <span className={styles.itemText}>
        <span className={styles.itemName}>{pl.lab.items[item.id].name}</span>
        <span className={styles.itemMeta}>
          {pl.lab.rarity[def.rarity]}
          {def.size === 2 && ` · ${pl.lab.backpack.big}`}
        </span>
        <span className={styles.itemAbout}>{pl.lab.items[item.id].about}</span>
      </span>
      {children && <span className={styles.itemActions}>{children}</span>}
    </div>
  );
}

/** A thing still hiding behind a question mark, shimmering. */
export function HiddenCard() {
  return (
    <div className={cx(styles.item, styles.hiddenItem)}>
      <span className={styles.itemPicture} aria-hidden="true">
        ?
      </span>
      <span className={styles.itemText}>
        <span className={styles.itemName}>…</span>
      </span>
    </div>
  );
}
