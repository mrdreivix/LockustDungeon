import { getRoom, unlockProgress, type RoomId, type RoomStatus } from '../../domain/house';
import { pl } from '../../i18n/pl';
import { useGameState } from '../../state/react/gameContext';
import { Button } from '../../ui/Button';
import { cx } from '../../ui/cx';
import { LineIcon } from '../../ui/icons/LineIcon';
import typography from '../../ui/typography.module.css';
import { screenForRoom } from '../navigation/screens';
import styles from './HouseScreen.module.css';
import { closedRoomMessage } from './roomAccess';

interface RoomCardProps {
  readonly room: RoomId;
  readonly status: RoomStatus;
  readonly onEnter: () => void;
}

/** Details of the room picked on the house map. */
export function RoomCard({ room, status, onEnter }: RoomCardProps) {
  const totalStudyMs = useGameState((state) => state.totalStudyMs);
  const copy = pl.rooms[room];
  const canEnter = status === 'available' && screenForRoom(room) !== null;

  return (
    <section className={styles.card} aria-live="polite">
      <p className={typography.eyebrow}>{pl.houseName}</p>
      <div className={styles.cardHeader}>
        <h1 className={styles.cardTitle}>{copy.name}</h1>
        <span className={cx(styles.badge, status === 'available' && styles.badgeOpen)}>
          {pl.roomStatus[status]}
        </span>
      </div>
      <p className={typography.lead}>{copy.description}</p>
      {canEnter && (
        <Button variant="primary" block onClick={onEnter}>
          {copy.enter}
        </Button>
      )}
      {status === 'locked' && <UnlockProgress room={room} totalStudyMs={totalStudyMs} />}
      {status === 'comingSoon' && (
        <p className={styles.building}>
          <LineIcon name="hammer" size={18} />
          {pl.house.building}
        </p>
      )}
    </section>
  );
}

interface UnlockProgressProps {
  readonly room: RoomId;
  readonly totalStudyMs: number;
}

/** How much study is still missing before a room opens. */
function UnlockProgress({ room, totalStudyMs }: UnlockProgressProps) {
  const rule = getRoom(room).unlock;
  if (!rule) return null;
  const { fraction } = unlockProgress(rule, { totalStudyMs });
  return (
    <div className={styles.unlock}>
      <p className={styles.unlockText}>
        <LineIcon name="lock" size={16} />
        {closedRoomMessage(room, { totalStudyMs })}
      </p>
      <div
        className={styles.unlockTrack}
        role="progressbar"
        aria-label={pl.unlock.progressLabel}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(fraction * 100)}
      >
        <div className={styles.unlockFill} style={{ width: `${fraction * 100}%` }} />
      </div>
    </div>
  );
}
