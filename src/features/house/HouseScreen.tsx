import { useMemo, useState } from 'react';
import { chronicleOf } from '../../domain/achievements';
import { ROOMS, type RoomId } from '../../domain/house';
import { pl } from '../../i18n/pl';
import type { Rect } from '../../render/core/scene';
import {
  HOUSE_ROOM_RECTS,
  HOUSE_WIDTH,
  houseScene,
  type HouseSceneProps,
} from '../../render/scenes/house';
import { useGameState } from '../../state/react/gameContext';
import { cx } from '../../ui/cx';
import { LineIcon } from '../../ui/icons/LineIcon';
import { overlayRect } from '../../ui/overlayRect';
import { SceneCanvas } from '../../ui/SceneCanvas';
import { useDaylight } from '../daylight/useDaylight';
import { usePufek } from '../creature/usePufek';
import { screenForRoom, type ScreenId } from '../navigation/screens';
import { chronicleSceneProps } from '../rooms/roomViews';
import { useSalonScene } from '../salon/useSalonScene';
import styles from './HouseScreen.module.css';
import { RoomCard } from './RoomCard';
import { useRoomStatuses } from './useRoomStatuses';

/** The map is a big picture with small animations; a calmer frame rate keeps it light. */
const HOUSE_FPS = 15;

interface HouseScreenProps {
  readonly onNavigate: (screen: ScreenId) => void;
}

/**
 * Cross-section of Pufek's house, by day or by night as outside, with a live miniature of
 * every room. Closed rooms are greyed out.
 */
export function HouseScreen({ onNavigate }: HouseScreenProps) {
  const statuses = useRoomStatuses();
  const daylight = useDaylight();
  const salon = useSalonScene();
  const history = useGameState((state) => state.history);
  const [selected, setSelected] = useState<RoomId>('salon');

  const pufek = usePufek();
  const chronicle = useMemo(
    () => chronicleSceneProps(chronicleOf(history), pufek),
    [history, pufek],
  );
  const sceneProps = useMemo<HouseSceneProps>(
    () => ({ daylight, statuses, salon, chronicle }),
    [daylight, statuses, salon, chronicle],
  );

  const enter = (room: RoomId) => {
    const target = screenForRoom(room);
    if (target && statuses[room] === 'available') onNavigate(target);
  };

  return (
    <div className={styles.screen}>
      <SceneCanvas
        className={styles.scene}
        scene={houseScene}
        sceneProps={sceneProps}
        label={pl.house.sceneLabel}
        fit="contain"
        maxFps={HOUSE_FPS}
      >
        {ROOMS.map((room) => {
          const status = statuses[room.id];
          const { name } = pl.rooms[room.id];
          const rect = HOUSE_ROOM_RECTS[room.id];
          return (
            <button
              key={room.id}
              type="button"
              className={cx(
                styles.hotspot,
                selected === room.id && styles.selected,
                isNearRightEdge(rect) && styles.tagAtEnd,
              )}
              style={overlayRect(rect, houseScene)}
              aria-pressed={selected === room.id}
              aria-label={`${name} – ${pl.roomStatus[status]}`}
              onClick={() => setSelected(room.id)}
              onDoubleClick={() => enter(room.id)}
            >
              <span className={styles.tag}>
                {status !== 'available' && <LineIcon name="lock" size={11} />}
                {name}
              </span>
            </button>
          );
        })}
      </SceneCanvas>
      <RoomCard room={selected} status={statuses[selected]} onEnter={() => enter(selected)} />
    </div>
  );
}

/**
 * Labels of rooms at the right edge would run off the screen, so they grow to the left — from
 * the bottom corner, clear of the label of the room next door at the top.
 */
function isNearRightEdge(rect: Rect): boolean {
  return rect.x + rect.width > HOUSE_WIDTH * 0.9;
}
