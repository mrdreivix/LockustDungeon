import {
  ALL_ROOMS,
  exploredOn,
  floorStatus,
  LANDS,
  levelXp,
  roomCount,
  treasureOn,
  type Land,
  type Treasure,
} from '../../domain/dungeon';
import { pl } from '../../i18n/pl';
import { cx } from '../../ui/cx';
import { LineIcon } from '../../ui/icons/LineIcon';
import { Sheet } from '../../ui/Sheet';
import { GearIcon } from '../armory/GearIcon';
import { CosmeticIcon } from '../wardrobe/CosmeticIcon';
import styles from './DungeonSheets.module.css';
import { treasureName } from './FloorSheet';
import type { DungeonView } from './useDungeon';

interface LandsSheetProps {
  readonly open: boolean;
  readonly view: DungeonView;
  /** Opens a floor's plan. */
  readonly onFloor: (floor: number) => void;
  readonly onClose: () => void;
}

/**
 * The scheme of the dungeons: Pufek's explorer level, then the five lands with their floors,
 * difficulty and treasures.
 */
export function LandsSheet({ open, view, onFloor, onClose }: LandsSheetProps) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={pl.dungeon.landsSheet.title}
      description={pl.dungeon.landsSheet.description}
      closeLabel={pl.common.close}
    >
      <ExplorerCard view={view} />
      {LANDS.map((land) => (
        <LandCard key={land.id} land={land} view={view} onFloor={onFloor} />
      ))}
    </Sheet>
  );
}

function ExplorerCard({ view }: { readonly view: DungeonView }) {
  const copy = pl.dungeon.landsSheet;
  const { level, xp, rooms } = view.progress;
  const from = levelXp(level);
  const need = levelXp(level + 1) - from;
  const into = xp - from;
  return (
    <section className={styles.explorer} aria-label={copy.explorer}>
      <p className={styles.explorerName}>{copy.explorer}</p>
      <p className={styles.explorerLevel}>{copy.level(level)}</p>
      <div
        className={styles.track}
        role="progressbar"
        aria-label={copy.progressLabel}
        aria-valuemin={0}
        aria-valuemax={need}
        aria-valuenow={into}
      >
        <div className={styles.fill} style={{ width: `${(into / need) * 100}%` }} />
      </div>
      <p className={styles.explorerLine}>{copy.xp(into, need)}</p>
      <p className={styles.explorerLine}>
        {copy.rooms(rooms, ALL_ROOMS)} · {copy.power(view.power)}
      </p>
    </section>
  );
}

interface LandCardProps {
  readonly land: Land;
  readonly view: DungeonView;
  readonly onFloor: (floor: number) => void;
}

function LandCard({ land, view, onFloor }: LandCardProps) {
  const copy = pl.dungeon.landsSheet;
  const names = pl.dungeon.lands[land.id];
  const { progress } = view;
  const floors = Array.from(
    { length: land.lastFloor - land.firstFloor + 1 },
    (_, i) => land.firstFloor + i,
  );
  const open = land.firstFloor <= progress.deepest;
  const done = floors.reduce((sum, floor) => sum + exploredOn(progress, floor), 0);
  const all = floors.reduce((sum, floor) => sum + roomCount(floor) - 1, 0);
  const treasures = floors.flatMap((floor) => {
    const treasure = treasureOn(floor);
    return treasure ? [{ floor, treasure }] : [];
  });
  const titleId = `land-${land.id}`;

  return (
    <section
      className={cx(styles.land, styles[land.id], !open && styles.landLocked)}
      aria-labelledby={titleId}
    >
      <div className={styles.landHeader}>
        <h3 id={titleId} className={styles.landName}>
          {LANDS.indexOf(land) + 1}. {names.name}
        </h3>
        <span className={styles.landFloors}>{copy.floors(land.firstFloor, land.lastFloor)}</span>
      </div>
      <p className={styles.landDescription}>{names.description}</p>
      <div className={styles.landFacts}>
        <span
          className={styles.difficulty}
          aria-label={copy.difficulty(land.difficulty, LANDS.length)}
        >
          {LANDS.map((other) => (
            <span
              key={other.id}
              aria-hidden="true"
              className={cx(styles.pip, other.difficulty <= land.difficulty && styles.pipOn)}
            />
          ))}
        </span>
        <span
          className={cx(
            styles.recommended,
            view.power >= land.recommendedPower && styles.recommendedMet,
          )}
        >
          {copy.recommended(land.recommendedPower)}
        </span>
      </div>

      <ul className={styles.floorPills}>
        {floors.map((floor) => {
          const status = floorStatus(progress, floor);
          return (
            <li key={floor}>
              <button
                type="button"
                className={cx(
                  styles.floorPill,
                  status === 'cleared' && styles.pillCleared,
                  status === 'locked' && styles.pillLocked,
                )}
                disabled={status === 'locked'}
                aria-label={copy.floorButton(floor, copy.floorStatus[status])}
                onClick={() => onFloor(floor)}
              >
                {status === 'locked' ? <LineIcon name="lock" size={14} /> : floor}
              </button>
            </li>
          );
        })}
      </ul>

      <p className={styles.landStatus}>
        {open ? copy.landRooms(done, all) : copy.locked(land.firstFloor - 1)}
      </p>

      {treasures.length > 0 && (
        <div className={styles.treasures}>
          <p className={styles.treasuresTitle}>{copy.treasures}</p>
          <ul className={styles.treasureList}>
            {treasures.map(({ floor, treasure }) => {
              const found = progress.treasures.has(floor);
              return (
                <li key={floor} className={cx(styles.treasure, found && styles.treasureFound)}>
                  <TreasureIcon treasure={treasure} />
                  <span>{copy.treasure(treasureName(treasure), floor)}</span>
                  {found && <span className={styles.foundBadge}>{copy.found}</span>}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}

function TreasureIcon({ treasure }: { readonly treasure: Treasure }) {
  return treasure.kind === 'cosmetic' ? (
    <CosmeticIcon item={treasure.id} size={30} />
  ) : (
    <GearIcon item={treasure.id} size={30} />
  );
}
