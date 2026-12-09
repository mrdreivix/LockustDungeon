import { useId, useMemo } from 'react';
import {
  COSMETICS,
  OUTFIT_SLOTS,
  ownsCosmetic,
  type Cosmetic,
  type OutfitSlot,
} from '../../domain/wardrobe';
import { pl } from '../../i18n/pl';
import { outfitPreviewScene, type OutfitPreviewProps } from '../../render/scenes/outfitPreview';
import { useGameActions } from '../../state/react/gameContext';
import { Button } from '../../ui/Button';
import { cx } from '../../ui/cx';
import { LineIcon } from '../../ui/icons/LineIcon';
import { SceneCanvas } from '../../ui/SceneCanvas';
import { Sheet } from '../../ui/Sheet';
import { dressedPufek } from '../creature/pufek';
import { itemSourceText } from '../rooms/itemSourceText';
import styles from './ClosetSheet.module.css';
import { CosmeticIcon } from './CosmeticIcon';
import type { OutfitView } from './useOutfit';

interface ClosetSheetProps {
  readonly open: boolean;
  readonly view: OutfitView;
  /** Scene time of the last change of clothes: the mirror shows a puff of smoke. */
  readonly dressedAt?: number;
  readonly onClose: () => void;
}

/** The open wardrobe: Pufek in the mirror and every item, by where it goes. */
export function ClosetSheet({ open, view, dressedAt, onClose }: ClosetSheetProps) {
  const preview = useMemo<OutfitPreviewProps>(
    () => ({ creature: dressedPufek(view.pose), dressedAt }),
    [view.pose, dressedAt],
  );
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={pl.closet.title}
      description={pl.closet.description}
      closeLabel={pl.common.close}
    >
      <div className={styles.mirror}>
        <SceneCanvas
          className={styles.preview}
          scene={outfitPreviewScene}
          sceneProps={preview}
          label={pl.closet.previewLabel}
          fit="contain"
        />
        <p className={styles.wearing} aria-live="polite">
          {pl.closet.wearing(view.worn.map(({ id }) => pl.closet.items[id]))}
        </p>
      </div>
      {OUTFIT_SLOTS.map((slot) => (
        <SlotSection key={slot} slot={slot} view={view} />
      ))}
    </Sheet>
  );
}

function SlotSection({ slot, view }: { readonly slot: OutfitSlot; readonly view: OutfitView }) {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId}>
      <h3 id={titleId} className={styles.slotTitle}>
        {pl.closet.slots[slot]}
      </h3>
      <ul className={styles.items}>
        {COSMETICS.filter((item) => item.slot === slot).map((item) => (
          <ItemCard key={item.id} item={item} view={view} />
        ))}
      </ul>
    </section>
  );
}

function ItemCard({ item, view }: { readonly item: Cosmetic; readonly view: OutfitView }) {
  const actions = useGameActions();
  const name = pl.closet.items[item.id];
  const owned = ownsCosmetic(item, view.unlocks);
  const worn = view.worn.some(({ id }) => id === item.id);
  return (
    <li className={cx(styles.item, worn && styles.worn, !owned && styles.locked)}>
      <CosmeticIcon item={item.id} size={52} className={styles.icon} />
      <div className={styles.text}>
        <h4 className={styles.name}>
          {name}
          {worn && <span className={styles.badge}>{pl.closet.worn}</span>}
        </h4>
        <p className={styles.source}>{itemSourceText(item.source, owned, pl.closet)}</p>
      </div>
      {owned ? (
        <Button
          variant={worn ? 'secondary' : 'primary'}
          className={styles.toggle}
          aria-label={`${worn ? pl.closet.takeOff : pl.closet.wear}: ${name}`}
          onClick={() => (worn ? actions.takeOff(item.slot) : actions.wear(item.id))}
        >
          {worn ? pl.closet.takeOff : pl.closet.wear}
        </Button>
      ) : (
        <span className={styles.lock}>
          <LineIcon name="lock" size={18} />
        </span>
      )}
    </li>
  );
}
