import { useId } from 'react';
import {
  canStore,
  CHEST_FIRST_SPACES,
  CHEST_MAX_SPACES,
  CHEST_OPENS_AT,
  CHEST_SPACE_EVERY,
  chestSpaceOpensAt,
  gearPlace,
  type Gear,
} from '../../domain/armory';
import { pl } from '../../i18n/pl';
import { useGameActions } from '../../state/react/gameContext';
import { Button } from '../../ui/Button';
import { cx } from '../../ui/cx';
import { LineIcon } from '../../ui/icons/LineIcon';
import { Sheet } from '../../ui/Sheet';
import { ChestIcon } from './ArmoryIcons';
import styles from './ArmorySheets.module.css';
import { GearIcon } from './GearIcon';
import { StatBonuses } from './RackSheet';
import type { ArmoryView } from './useArmory';

interface ChestSheetProps {
  readonly open: boolean;
  readonly view: ArmoryView;
  readonly onClose: () => void;
}

/** The chest: shut at first, then a stash whose spaces open one by one with study. */
export function ChestSheet({ open, view, onClose }: ChestSheetProps) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={pl.chest.title}
      description={pl.chest.description}
      closeLabel={pl.common.close}
    >
      {view.armory.spaces === 0 ? (
        <ShutChest totalStudyMs={view.totalStudyMs} />
      ) : (
        <OpenChest view={view} />
      )}
    </Sheet>
  );
}

function ShutChest({ totalStudyMs }: { readonly totalStudyMs: number }) {
  const fraction = Math.min(1, totalStudyMs / CHEST_OPENS_AT);
  return (
    <div className={styles.shut}>
      <ChestIcon locked size={76} />
      <p className={styles.shutText}>
        {pl.chest.locked(CHEST_OPENS_AT, CHEST_OPENS_AT - totalStudyMs)}
      </p>
      <div
        className={styles.track}
        role="progressbar"
        aria-label={pl.chest.progressLabel}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(fraction * 100)}
      >
        <div className={styles.fill} style={{ width: `${fraction * 100}%` }} />
      </div>
      <p className={styles.rule}>
        {pl.chest.rule(CHEST_FIRST_SPACES, CHEST_SPACE_EVERY, CHEST_MAX_SPACES)}
      </p>
    </div>
  );
}

function OpenChest({ view }: { readonly view: ArmoryView }) {
  const titleId = useId();
  const { armory, totalStudyMs } = view;
  const used = armory.stored.length;
  const full = used >= armory.spaces;
  const toPutAway = armory.owned.filter((item) => gearPlace(armory, item.id) !== 'chest');
  const nextSpaceIn =
    armory.spaces < CHEST_MAX_SPACES ? chestSpaceOpensAt(armory.spaces) - totalStudyMs : null;
  return (
    <>
      <div className={styles.chestSummary}>
        <p className={styles.used}>{pl.chest.hint(used, armory.spaces)}</p>
        <p className={styles.next}>
          {nextSpaceIn === null
            ? pl.chest.biggest(CHEST_MAX_SPACES)
            : pl.chest.nextSpace(nextSpaceIn)}
        </p>
      </div>
      <ul className={styles.spaces}>
        {Array.from({ length: CHEST_MAX_SPACES }, (_, index) => (
          <ChestSpace key={index} index={index} view={view} />
        ))}
      </ul>
      <section aria-labelledby={titleId}>
        <h3 id={titleId} className={styles.groupTitle}>
          {pl.chest.putAwayTitle}
        </h3>
        {toPutAway.length === 0 ? (
          <p className={styles.note}>{pl.chest.nothingToPutAway}</p>
        ) : (
          <>
            {full && <p className={styles.note}>{pl.chest.full}</p>}
            <ul className={styles.items}>
              {toPutAway.map((item) => (
                <PutAwayCard key={item.id} item={item} view={view} />
              ))}
            </ul>
          </>
        )}
      </section>
    </>
  );
}

/** One space of the chest: something stored (tap to take it out), free, or not open yet. */
function ChestSpace({ index, view }: { readonly index: number; readonly view: ArmoryView }) {
  const actions = useGameActions();
  const { armory } = view;
  const item = armory.stored[index];
  if (item) {
    const name = pl.rack.items[item.id];
    return (
      <li className={styles.space}>
        <button
          type="button"
          className={cx(styles.spaceBox, styles.stored)}
          aria-label={`${pl.chest.takeOut}: ${name}`}
          onClick={() => actions.takeOut(item.id)}
        >
          <GearIcon item={item.id} size={40} />
          <span className={styles.spaceName}>{name}</span>
          <span className={styles.takeOut}>{pl.chest.takeOut}</span>
        </button>
      </li>
    );
  }
  if (index < armory.spaces) {
    return (
      <li className={styles.space}>
        <span className={cx(styles.spaceBox, styles.free)}>{pl.chest.free}</span>
      </li>
    );
  }
  const opensAt = chestSpaceOpensAt(index);
  return (
    <li className={styles.space}>
      <span className={cx(styles.spaceBox, styles.shutSpace)}>
        <LineIcon name="lock" size={16} />
        <span className="sr-only">{pl.chest.spaceLocked(opensAt)}</span>
        <span aria-hidden="true">{pl.chest.spaceAt(opensAt)}</span>
      </span>
    </li>
  );
}

function PutAwayCard({ item, view }: { readonly item: Gear; readonly view: ArmoryView }) {
  const actions = useGameActions();
  const name = pl.rack.items[item.id];
  const carried = gearPlace(view.armory, item.id) === 'equipped';
  return (
    <li className={cx(styles.item, styles.compact)}>
      <GearIcon item={item.id} size={44} className={styles.icon} />
      <div className={styles.text}>
        <h4 className={styles.name}>
          {name}
          {carried && <span className={styles.badge}>{pl.rack.equipped}</span>}
        </h4>
        <StatBonuses stats={item.stats} />
      </div>
      <Button
        variant="secondary"
        className={styles.toggle}
        aria-label={`${pl.chest.putAway}: ${name}`}
        disabled={!canStore(view.armory, item.id)}
        onClick={() => actions.store(item.id)}
      >
        {pl.chest.putAway}
      </Button>
    </li>
  );
}
