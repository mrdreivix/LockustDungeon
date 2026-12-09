import { useState, type CSSProperties } from 'react';
import {
  floorPlan,
  frontierOf,
  isGuardianFloor,
  LANDS,
  landOf,
  roomCount,
  roomXp,
  treasureOn,
  exploredOn,
  FLOOR_COUNT,
  type DungeonRoom,
  type Exploration,
  type FloorPlan,
  type RoomKind,
  type Treasure,
} from '../../domain/dungeon';
import { pl } from '../../i18n/pl';
import { useGameActions } from '../../state/react/gameContext';
import { Button } from '../../ui/Button';
import { cx } from '../../ui/cx';
import { KeyIcon } from '../../ui/icons/GameIcons';
import { LineIcon } from '../../ui/icons/LineIcon';
import { Sheet } from '../../ui/Sheet';
import styles from './DungeonSheets.module.css';
import { PufekMarker, RoomKindIcon } from './DungeonIcons';
import type { DungeonView } from './useDungeon';

interface FloorSheetProps {
  readonly open: boolean;
  readonly floor: number;
  readonly view: DungeonView;
  /** Shows another floor in the sheet. */
  readonly onFloor: (floor: number) => void;
  readonly onClose: () => void;
}

/** One floor: its plan, the next room to explore (for a key) and what lies there. */
export function FloorSheet({ open, floor, view, onFloor, onClose }: FloorSheetProps) {
  const land = landOf(floor);
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={pl.dungeon.floor.title(floor)}
      description={pl.dungeon.floor.description(
        pl.dungeon.lands[land.id].name,
        LANDS.indexOf(land) + 1,
        LANDS.length,
      )}
      closeLabel={pl.common.close}
    >
      {/* a new floor starts with nothing chosen and no news */}
      <FloorBody key={floor} floor={floor} view={view} onFloor={onFloor} />
    </Sheet>
  );
}

interface FloorBodyProps {
  readonly floor: number;
  readonly view: DungeonView;
  readonly onFloor: (floor: number) => void;
}

function FloorBody({ floor, view, onFloor }: FloorBodyProps) {
  const actions = useGameActions();
  const { progress, keys } = view;
  const plan = floorPlan(floor);
  const explored = progress.explored.get(floor) ?? new Set<number>();
  const frontier = frontierOf(progress, floor);
  const [chosen, setChosen] = useState<number | null>(null);
  const [news, setNews] = useState<Exploration | null>(null);
  const target = frontier.find((room) => room.index === chosen) ?? frontier[0] ?? null;
  const pufekRoom = [...explored].at(-1) ?? 0;

  const exploreTarget = () => {
    if (!target) return;
    const result = actions.explore(floor, target.index);
    if (result) {
      setNews(result);
      setChosen(null);
    }
  };

  return (
    <>
      <nav className={styles.switcher} aria-label={pl.dungeon.floor.title(floor)}>
        {floor > 1 && (
          <button type="button" className={styles.switch} onClick={() => onFloor(floor - 1)}>
            <LineIcon name="chevron" size={16} />
            {pl.dungeon.floor.previous(floor - 1)}
          </button>
        )}
        {floor < progress.deepest && floor < FLOOR_COUNT && (
          <button
            type="button"
            className={cx(styles.switch, styles.switchNext)}
            onClick={() => onFloor(floor + 1)}
          >
            {pl.dungeon.floor.next(floor + 1)}
            <LineIcon name="chevron" size={16} className={styles.flip} />
          </button>
        )}
      </nav>

      <div className={styles.floorStats}>
        <span>{pl.dungeon.floor.explored(exploredOn(progress, floor), roomCount(floor) - 1)}</span>
        <span>{pl.dungeon.floor.roomXp(roomXp(floor, 'chamber'))}</span>
      </div>

      <PlanView
        plan={plan}
        explored={explored}
        frontier={frontier}
        chosen={target?.index ?? null}
        pufekRoom={pufekRoom}
        fresh={news?.floor === floor ? news.room.index : null}
        onChoose={setChosen}
      />
      {frontier.length > 1 && <p className={styles.hint}>{pl.dungeon.floor.chooseHint}</p>}

      <div className={styles.exploreRow}>
        <Button
          variant="primary"
          className={styles.explore}
          disabled={!target || keys < 1}
          onClick={exploreTarget}
        >
          {pl.dungeon.floor.explore}
          <span className={styles.cost}>
            <KeyIcon size={18} />
            {pl.dungeon.floor.cost}
          </span>
        </Button>
        <p className={styles.keys}>
          {!target
            ? pl.dungeon.floor.allExplored
            : keys < 1
              ? pl.dungeon.floor.noKeys
              : pl.dungeon.floor.keysLeft(keys)}
        </p>
      </div>

      <div aria-live="polite">{news && <News news={news} onFloor={onFloor} />}</div>
      <FloorNotes floor={floor} view={view} />
    </>
  );
}

/** Ways in and out are lavender, gold rooms gold, the guardian's grey. */
const ROOM_LOOKS: Readonly<Record<RoomKind, string | undefined>> = {
  entrance: styles.roomWay,
  stairs: styles.roomWay,
  treasure: styles.roomGold,
  hoard: styles.roomGold,
  guardian: styles.roomGuardian,
  chamber: undefined,
};

interface PlanViewProps {
  readonly plan: FloorPlan;
  readonly explored: ReadonlySet<number>;
  readonly frontier: readonly DungeonRoom[];
  readonly chosen: number | null;
  readonly pufekRoom: number;
  /** The room explored just now: it pops up. */
  readonly fresh: number | null;
  readonly onChoose: (room: number) => void;
}

/**
 * The floor's plan on a grid: rooms on even tracks, corridors on the odd ones between them.
 * Explored rooms show what they are; rooms next to them are question marks to choose from;
 * the rest stays hidden.
 */
function PlanView({ plan, explored, frontier, chosen, pufekRoom, fresh, onChoose }: PlanViewProps) {
  const columns = plan.rooms.map((room) => room.column);
  const rows = plan.rooms.map((room) => room.row);
  const minColumn = Math.min(...columns);
  const minRow = Math.min(...rows);
  const tracks = (count: number) =>
    Array.from({ length: 2 * count - 1 }, (_, i) =>
      i % 2 === 0 ? 'var(--room)' : 'var(--corridor)',
    ).join(' ');
  const style = {
    gridTemplateColumns: tracks(Math.max(...columns) - minColumn + 1),
    gridTemplateRows: tracks(Math.max(...rows) - minRow + 1),
  } satisfies CSSProperties;
  const place = (column: number, row: number) => ({
    gridColumn: column - 2 * minColumn + 1,
    gridRow: row - 2 * minRow + 1,
  });
  const isFrontier = (index: number) => frontier.some((room) => room.index === index);
  const visible = plan.rooms.filter((room) => explored.has(room.index) || isFrontier(room.index));

  return (
    <div className={styles.planFrame}>
      <ul className={styles.plan} style={style} aria-label={pl.dungeon.floor.planLabel(plan.floor)}>
        {visible.map((room) => {
          if (room.from === null) return null;
          const from = plan.rooms[room.from]!;
          const horizontal = from.row === room.row;
          return (
            <li
              key={`corridor-${room.index}`}
              aria-hidden="true"
              className={cx(
                styles.corridor,
                horizontal ? styles.horizontal : styles.vertical,
                explored.has(room.index) && styles.litCorridor,
              )}
              style={place(room.column + from.column, room.row + from.row)}
            />
          );
        })}
        {visible.map((room) => {
          const position = place(2 * room.column, 2 * room.row);
          if (explored.has(room.index)) {
            const kind = pl.dungeon.roomKinds[room.kind];
            return (
              <li
                key={room.index}
                className={cx(
                  styles.room,
                  ROOM_LOOKS[room.kind],
                  room.index === fresh && styles.fresh,
                )}
                style={position}
              >
                <RoomKindIcon kind={room.kind} size={30} />
                <span className="sr-only">
                  {pl.dungeon.floor.roomExplored(room.index + 1, kind)}
                  {room.index === pufekRoom ? ` – ${pl.dungeon.floor.pufekHere}` : ''}
                </span>
                {room.index === pufekRoom && <PufekMarker className={styles.pufek} />}
              </li>
            );
          }
          return (
            <li key={room.index} className={styles.roomSlot} style={position}>
              <button
                type="button"
                className={cx(styles.room, styles.unknown, room.index === chosen && styles.chosen)}
                aria-pressed={room.index === chosen}
                aria-label={pl.dungeon.floor.roomUnknown(room.index + 1)}
                onClick={() => onChoose(room.index)}
              >
                ?
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

interface NewsProps {
  readonly news: Exploration;
  readonly onFloor: (floor: number) => void;
}

/** What the last exploration brought; a treasure or a new level makes it gold. */
function News({ news, onFloor }: NewsProps) {
  const { treasure } = news;
  const leveledUp = news.level > news.levelBefore;
  const lines = [pl.dungeon.result.xp(pl.dungeon.roomKinds[news.room.kind], news.xp)];
  if (news.room.kind === 'guardian') lines.push(pl.dungeon.result.guardian);
  if (news.room.kind === 'hoard') lines.push(pl.dungeon.result.hoard);
  if (treasure) {
    lines.push(pl.dungeon.result.treasure(treasureName(treasure), treasurePlace(treasure)));
  }
  if (leveledUp) lines.push(pl.dungeon.result.levelUp(news.level));
  if (news.opened) lines.push(pl.dungeon.result.opened(news.opened));
  return (
    <div className={cx(styles.news, (treasure || leveledUp) && styles.bigNews)}>
      {lines.map((text) => (
        <p key={text} className={styles.newsLine}>
          {text}
        </p>
      ))}
      {news.opened && (
        <Button variant="primary" onClick={() => onFloor(news.opened!)}>
          {pl.dungeon.floor.goDown(news.opened)}
        </Button>
      )}
    </div>
  );
}

function FloorNotes({ floor, view }: { readonly floor: number; readonly view: DungeonView }) {
  const treasure = treasureOn(floor);
  const notes: string[] = [];
  if (isGuardianFloor(floor)) {
    notes.push(pl.dungeon.floor.guardian(pl.dungeon.lands[landOf(floor).id].guardian));
  }
  if (treasure) {
    notes.push(
      view.progress.treasures.has(floor)
        ? pl.dungeon.floor.treasureFound(treasureName(treasure), treasurePlace(treasure))
        : pl.dungeon.floor.treasureHidden,
    );
  }
  if (floor === FLOOR_COUNT) notes.push(pl.dungeon.floor.hoard);
  if (notes.length === 0) return null;
  return (
    <ul className={styles.notes}>
      {notes.map((note) => (
        <li key={note}>{note}</li>
      ))}
    </ul>
  );
}

export function treasureName(treasure: Treasure): string {
  return treasure.kind === 'cosmetic' ? pl.closet.items[treasure.id] : pl.rack.items[treasure.id];
}

function treasurePlace(treasure: Treasure): string {
  return pl.dungeon.treasurePlace[treasure.kind];
}
