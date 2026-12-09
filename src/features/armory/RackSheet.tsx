import { useId, useMemo } from 'react';
import {
  GEAR,
  GEAR_SLOTS,
  GEAR_STAT_KEYS,
  gearPlace,
  type Gear,
  type GearSlot,
  type GearStats,
} from '../../domain/armory';
import { pl } from '../../i18n/pl';
import { gearPreviewScene, type GearPreviewProps } from '../../render/scenes/gearPreview';
import { useGameActions } from '../../state/react/gameContext';
import { Button } from '../../ui/Button';
import { cx } from '../../ui/cx';
import { LineIcon } from '../../ui/icons/LineIcon';
import { SceneCanvas } from '../../ui/SceneCanvas';
import { Sheet } from '../../ui/Sheet';
import { usePufek } from '../creature/usePufek';
import { itemSourceText } from '../rooms/itemSourceText';
import styles from './ArmorySheets.module.css';
import { GearIcon } from './GearIcon';
import type { ArmoryView } from './useArmory';

interface RackSheetProps {
  readonly open: boolean;
  readonly view: ArmoryView;
  /** Scene time of the last change of gear: Pufek's picture shows a puff of smoke. */
  readonly changedAt?: number;
  readonly onClose: () => void;
}

/** The weapon rack: Pufek with what he carries, his strength, and every piece of gear. */
export function RackSheet({ open, view, changedAt, onClose }: RackSheetProps) {
  const pufek = usePufek();
  const preview = useMemo<GearPreviewProps>(
    () => ({ creature: pufek, gear: view.pose, changedAt }),
    [pufek, view.pose, changedAt],
  );
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={pl.rack.title}
      description={pl.rack.description}
      closeLabel={pl.common.close}
    >
      <div className={styles.loadout}>
        <SceneCanvas
          className={styles.preview}
          scene={gearPreviewScene}
          sceneProps={preview}
          label={pl.rack.previewLabel}
          fit="contain"
        />
        <p className={styles.carrying} aria-live="polite">
          {pl.rack.carrying(view.carried.map(({ id }) => pl.rack.items[id]))}
        </p>
        <StatTotals stats={view.stats} />
      </div>
      {GEAR_SLOTS.map((slot) => (
        <SlotSection key={slot} slot={slot} view={view} />
      ))}
    </Sheet>
  );
}

/** Pufek's attack, defence and magic with what he carries. */
function StatTotals({ stats }: { readonly stats: GearStats }) {
  return (
    <dl className={styles.totals} aria-label={pl.rack.powerLabel}>
      {GEAR_STAT_KEYS.map((stat) => (
        <div key={stat} className={styles.total}>
          <dt className={styles.totalName}>
            <span className={cx(styles.statDot, styles[stat])} />
            {pl.rack.stats[stat]}
          </dt>
          <dd className={styles.totalValue}>{stats[stat]}</dd>
        </div>
      ))}
    </dl>
  );
}

function SlotSection({ slot, view }: { readonly slot: GearSlot; readonly view: ArmoryView }) {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId}>
      <h3 id={titleId} className={styles.groupTitle}>
        {pl.rack.slots[slot]}
      </h3>
      <ul className={styles.items}>
        {GEAR.filter((item) => item.slot === slot).map((item) => (
          <GearCard key={item.id} item={item} view={view} />
        ))}
      </ul>
    </section>
  );
}

function GearCard({ item, view }: { readonly item: Gear; readonly view: ArmoryView }) {
  const actions = useGameActions();
  const name = pl.rack.items[item.id];
  const place = gearPlace(view.armory, item.id);
  const owned = place !== 'missing';
  const carried = place === 'equipped';
  const verbs = pl.rack.verbs[item.slot];
  return (
    <li className={cx(styles.item, carried && styles.carried, !owned && styles.locked)}>
      <GearIcon item={item.id} size={52} className={styles.icon} />
      <div className={styles.text}>
        <h4 className={styles.name}>
          {name}
          {carried && <span className={styles.badge}>{pl.rack.equipped}</span>}
          {place === 'chest' && (
            <span className={cx(styles.badge, styles.chestBadge)}>{pl.rack.inChest}</span>
          )}
        </h4>
        <StatBonuses stats={item.stats} />
        <p className={styles.source}>{itemSourceText(item.source, owned, pl.rack)}</p>
      </div>
      {owned ? (
        <Button
          variant={carried ? 'secondary' : 'primary'}
          className={styles.toggle}
          aria-label={`${carried ? verbs.unequip : verbs.equip}: ${name}`}
          onClick={() => (carried ? actions.unequip(item.slot) : actions.equip(item.id))}
        >
          {carried ? verbs.unequip : verbs.equip}
        </Button>
      ) : (
        <span className={styles.lock}>
          <LineIcon name="lock" size={18} />
        </span>
      )}
    </li>
  );
}

/** What a piece of gear adds, e.g. "Atak +3 · Magia +1". */
export function StatBonuses({ stats }: { readonly stats: GearStats }) {
  const bonuses = GEAR_STAT_KEYS.filter((stat) => stats[stat] > 0);
  return (
    <ul className={styles.bonuses}>
      {bonuses.map((stat) => (
        <li key={stat} className={styles.bonus}>
          <span className={cx(styles.statDot, styles[stat])} />
          {pl.rack.bonus(stat, stats[stat])}
        </li>
      ))}
    </ul>
  );
}
