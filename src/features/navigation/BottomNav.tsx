import { pl } from '../../i18n/pl';
import { useGameState } from '../../state/react/gameContext';
import { cx } from '../../ui/cx';
import { LineIcon, type LineIconName } from '../../ui/icons/LineIcon';
import { useToast } from '../../ui/toast/toastContext';
import { closedRoomMessage } from '../house/roomAccess';
import { useRoomStatuses } from '../house/useRoomStatuses';
import styles from './BottomNav.module.css';
import { NAV_ROOMS, type NavRoom, type ScreenId } from './screens';

const ICONS: Readonly<Record<NavRoom, LineIconName>> = {
  salon: 'salon',
  kitchen: 'kitchen',
  chronicle: 'chronicle',
  wardrobe: 'wardrobe',
  armory: 'armory',
  shop: 'shop',
  cellar: 'cellar',
};

interface BottomNavProps {
  readonly current: ScreenId;
  readonly onNavigate: (screen: ScreenId) => void;
}

/** Room tabs. Rooms that are still closed stay visible but greyed out with a padlock. */
export function BottomNav({ current, onNavigate }: BottomNavProps) {
  const statuses = useRoomStatuses();
  const totalStudyMs = useGameState((state) => state.totalStudyMs);
  const showToast = useToast();

  return (
    <nav className={styles.nav} aria-label={pl.nav.label}>
      {NAV_ROOMS.map((room) => {
        const copy = pl.rooms[room];
        const open = statuses[room] === 'available';
        // the dungeons lie under the cellar: its tab stays lit down there
        const active = open && (room === current || (room === 'cellar' && current === 'dungeon'));
        return (
          <button
            key={room}
            type="button"
            className={cx(styles.tab, active && styles.active, !open && styles.soon)}
            aria-current={active ? 'page' : undefined}
            aria-disabled={open ? undefined : true}
            aria-label={open ? copy.name : `${copy.name} – ${pl.roomStatus[statuses[room]]}`}
            onClick={() =>
              open ? onNavigate(room) : showToast(closedRoomMessage(room, { totalStudyMs }))
            }
          >
            <span className={styles.icon}>
              <LineIcon name={ICONS[room]} />
              {!open && (
                <span className={styles.lock}>
                  <LineIcon name="lock" size={11} />
                </span>
              )}
            </span>
            <span className={styles.label}>{copy.tab}</span>
          </button>
        );
      })}
    </nav>
  );
}
