import { useId } from 'react';
import chestPictureUrl from '../../assets/chest/chest.webp';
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
import { Sheet } from '../../ui/Sheet';
import shared from './ArmorySheets.module.css';
import styles from './ChestSheet.module.css';
import { GearIcon } from './GearIcon';
import { StatBonuses } from './RackSheet';
import type { ArmoryView } from './useArmory';

interface ChestSheetProps {
  readonly open: boolean;
  readonly view: ArmoryView;
  readonly onClose: () => void;
}

/**
 * The chest, painted after the player's design (`docs/skrzynia-okno.jpg`): a plaque that says
 * how full it is, all its spaces — taken, free, or locked with the study time they open at —
 * and the gear that can be put away. While the chest is shut, every space is locked and the
 * plaque says when it opens.
 */
export function ChestSheet({ open, view, onClose }: ChestSheetProps) {
  const shut = view.armory.spaces === 0;
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={pl.chest.title}
      description={pl.chest.description}
      closeLabel={pl.common.close}
      look="framed"
      art={<img src={chestPictureUrl} alt="" width={395} height={425} />}
    >
      <Plaque view={view} />
      <Spaces view={view} />
      {shut ? (
        <p className={styles.note}>
          {pl.chest.rule(CHEST_FIRST_SPACES, CHEST_SPACE_EVERY, CHEST_MAX_SPACES)}
        </p>
      ) : (
        <PutAway view={view} />
      )}
    </Sheet>
  );
}

/** The purple plaque: how full the chest is and when it grows — or, while shut, when it opens. */
function Plaque({ view }: { readonly view: ArmoryView }) {
  const { armory, totalStudyMs } = view;
  if (armory.spaces === 0) {
    const fraction = Math.min(1, totalStudyMs / CHEST_OPENS_AT);
    return (
      <div className={styles.plaque}>
        <p className={styles.plaqueTitle}>{pl.chest.shut}</p>
        <p className={styles.plaqueText}>
          {pl.chest.opens(CHEST_OPENS_AT, CHEST_OPENS_AT - totalStudyMs)}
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
      </div>
    );
  }
  const nextSpaceIn =
    armory.spaces < CHEST_MAX_SPACES ? chestSpaceOpensAt(armory.spaces) - totalStudyMs : null;
  return (
    <div className={styles.plaque}>
      <p className={styles.plaqueTitle}>{pl.chest.hint(armory.stored.length, armory.spaces)}</p>
      <p className={styles.plaqueText}>
        {nextSpaceIn === null
          ? pl.chest.biggest(CHEST_MAX_SPACES)
          : pl.chest.nextSpace(nextSpaceIn)}
      </p>
    </div>
  );
}

/** Every space of the chest, four in a row. */
function Spaces({ view }: { readonly view: ArmoryView }) {
  return (
    <>
      <ul className={styles.spaces} aria-label={pl.chest.spacesLabel}>
        {Array.from({ length: CHEST_MAX_SPACES }, (_, index) => (
          <li key={index} className={styles.spaceItem}>
            <Space index={index} view={view} />
          </li>
        ))}
      </ul>
      {view.armory.stored.length > 0 && <p className={styles.hint}>{pl.chest.takeOutHint}</p>}
    </>
  );
}

/** One space: something stored (tap to take it out), free, or not open yet. */
function Space({ index, view }: { readonly index: number; readonly view: ArmoryView }) {
  const actions = useGameActions();
  const { armory } = view;
  const item = armory.stored[index];
  if (item) {
    const label = `${pl.chest.takeOut}: ${pl.rack.items[item.id]}`;
    return (
      <button
        type="button"
        className={cx(styles.tile, styles.space, styles.taken, styles.takeOut)}
        aria-label={label}
        title={label}
        onClick={() => actions.takeOut(item.id)}
      >
        <GearIcon item={item.id} className={styles.thing} />
      </button>
    );
  }
  if (index < armory.spaces) {
    return (
      <span className={cx(styles.tile, styles.space, styles.free)}>
        <span className="sr-only">{pl.chest.free}</span>
      </span>
    );
  }
  const opensAt = chestSpaceOpensAt(index);
  return (
    <span className={cx(styles.tile, styles.space, styles.locked)}>
      <span className="sr-only">{pl.chest.spaceLocked(opensAt)}</span>
      <span className={styles.opensAt} aria-hidden="true">
        {pl.chest.spaceAt(opensAt)}
      </span>
    </span>
  );
}

/** Gear that can go into the chest: on the rack, or carried by Pufek. */
function PutAway({ view }: { readonly view: ArmoryView }) {
  const titleId = useId();
  const { armory } = view;
  const full = armory.stored.length >= armory.spaces;
  const toPutAway = armory.owned.filter((item) => gearPlace(armory, item.id) !== 'chest');
  return (
    <section aria-labelledby={titleId}>
      <h3 id={titleId} className={styles.groupTitle}>
        {pl.chest.putAwayTitle}
      </h3>
      {toPutAway.length === 0 ? (
        <p className={styles.note}>{pl.chest.nothingToPutAway}</p>
      ) : (
        <>
          {full && <p className={cx(styles.note, styles.noteAbove)}>{pl.chest.full}</p>}
          <ul className={styles.things}>
            {toPutAway.map((item) => (
              <PutAwayCard key={item.id} item={item} view={view} />
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

function PutAwayCard({ item, view }: { readonly item: Gear; readonly view: ArmoryView }) {
  const actions = useGameActions();
  const name = pl.rack.items[item.id];
  const carried = gearPlace(view.armory, item.id) === 'equipped';
  return (
    <li className={styles.thingCard}>
      <span className={cx(styles.tile, styles.taken, styles.mini)}>
        <GearIcon item={item.id} className={styles.thing} />
      </span>
      <div className={shared.text}>
        <h4 className={shared.name}>
          {name}
          {carried && <span className={shared.badge}>{pl.rack.equipped}</span>}
        </h4>
        <StatBonuses stats={item.stats} />
      </div>
      <Button
        variant="secondary"
        className={shared.toggle}
        aria-label={`${pl.chest.putAway}: ${name}`}
        disabled={!canStore(view.armory, item.id)}
        onClick={() => actions.store(item.id)}
      >
        {pl.chest.putAway}
      </Button>
    </li>
  );
}
