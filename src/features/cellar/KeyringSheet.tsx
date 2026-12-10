import keyCommonUrl from '../../assets/keys/key-common.webp';
import keyEpicUrl from '../../assets/keys/key-epic.webp';
import keyLegendaryUrl from '../../assets/keys/key-legendary.webp';
import keyRareUrl from '../../assets/keys/key-rare.webp';
import keyringUrl from '../../assets/keys/keyring.webp';
import { KEY_RARITIES, totalKeys, type KeyCounts, type KeyRarity } from '../../domain/keys';
import { pl } from '../../i18n/pl';
import { cx } from '../../ui/cx';
import { Plaque } from '../../ui/Plaque';
import { Sheet } from '../../ui/Sheet';
import styles from './KeyringSheet.module.css';

/** The keys from the player's picture (`docs/klucze.png`), each with its own glow. */
const KEY_PICTURES: Readonly<Record<KeyRarity, { readonly url: string; readonly width: number }>> =
  {
    common: { url: keyCommonUrl, width: 107 },
    rare: { url: keyRareUrl, width: 139 },
    epic: { url: keyEpicUrl, width: 143 },
    legendary: { url: keyLegendaryUrl, width: 189 },
  };

interface KeyringSheetProps {
  readonly open: boolean;
  readonly counts: KeyCounts;
  readonly onClose: () => void;
}

/**
 * The key ring from the cellar wall, opened: how many keys of each kind Pufek has, from the
 * normal dungeon keys to the legendary ones. A kind he has none of is shown faded.
 */
export function KeyringSheet({ open, counts, onClose }: KeyringSheetProps) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={pl.keyring.title}
      description={pl.keyring.description}
      closeLabel={pl.common.close}
      look="framed"
      art={<img src={keyringUrl} alt="" width={240} height={243} />}
    >
      <Plaque title={pl.keyring.total(totalKeys(counts))} text={pl.keyring.commonRule} />
      <ul className={styles.kinds} aria-label={pl.keyring.kindsLabel}>
        {KEY_RARITIES.map((rarity) => {
          const count = counts[rarity];
          const name = pl.keyring.rarities[rarity];
          const picture = KEY_PICTURES[rarity];
          return (
            <li
              key={rarity}
              className={cx(styles.kind, styles[rarity], count === 0 && styles.none)}
            >
              <span className={styles.tile} aria-hidden="true">
                <img
                  className={styles.key}
                  src={picture.url}
                  alt=""
                  width={picture.width}
                  height={320}
                />
                <span className={styles.count}>{count}</span>
              </span>
              <span className={styles.name} aria-hidden="true">
                {name}
              </span>
              <span className="sr-only">{pl.keyring.count(name, count)}</span>
            </li>
          );
        })}
      </ul>
    </Sheet>
  );
}
