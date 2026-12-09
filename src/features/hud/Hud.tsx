import { isRunning } from '../../domain/session';
import { pl } from '../../i18n/pl';
import { useGameState } from '../../state/react/gameContext';
import { cx } from '../../ui/cx';
import { KeyIcon, StarIcon } from '../../ui/icons/GameIcons';
import { LineIcon } from '../../ui/icons/LineIcon';
import { MusicButton } from '../music/MusicButton';
import type { ScreenId } from '../navigation/screens';
import styles from './Hud.module.css';

interface HudProps {
  readonly screen: ScreenId;
  readonly onOpenHouse: () => void;
}

/** Top bar: where you are on the left, your resources and the music switch on the right. */
export function Hud({ screen, onOpenHouse }: HudProps) {
  const wallet = useGameState((state) => state.wallet);

  return (
    <header className={styles.hud}>
      <HudStatus screen={screen} onOpenHouse={onOpenHouse} />
      <div className={styles.right}>
        <ul className={styles.resources} aria-label={pl.hud.resources}>
          <li className={styles.pill}>
            <StarIcon size={24} />
            <span className="sr-only">{pl.hud.skillPoints}:</span>
            {/* the key restarts the "pop" animation whenever the number changes */}
            <span key={wallet.skillPoints} className={styles.count}>
              {wallet.skillPoints}
            </span>
          </li>
          <li className={styles.pill}>
            <KeyIcon size={24} />
            <span className="sr-only">{pl.hud.keys}:</span>
            <span key={wallet.keys} className={styles.count}>
              {wallet.keys}
            </span>
          </li>
        </ul>
        <MusicButton />
      </div>
    </header>
  );
}

/** Focus mode while studying, the house name on the map, otherwise the way to the map. */
function HudStatus({ screen, onOpenHouse }: HudProps) {
  const session = useGameState((state) => state.session);

  if (session) {
    const running = isRunning(session);
    return (
      <span className={cx(styles.pill, styles.status)}>
        <span className={cx(styles.dot, !running && styles.dotPaused)} aria-hidden="true" />
        {running ? pl.hud.focus : pl.hud.onBreak}
      </span>
    );
  }
  if (screen === 'house') {
    return <span className={cx(styles.pill, styles.status)}>{pl.houseName}</span>;
  }
  return (
    <button type="button" className={cx(styles.pill, styles.houseButton)} onClick={onOpenHouse}>
      <LineIcon name="house" size={20} />
      {pl.hud.house}
    </button>
  );
}
