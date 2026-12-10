import { useState } from 'react';
import { isRunning } from '../../domain/session';
import { pl } from '../../i18n/pl';
import { useGameState } from '../../state/react/gameContext';
import { cx } from '../../ui/cx';
import { KeyIcon, StarIcon } from '../../ui/icons/GameIcons';
import { LineIcon } from '../../ui/icons/LineIcon';
import { LevelBadge } from '../level/LevelBadge';
import { LevelSheet } from '../level/LevelSheet';
import { levelFraction, useLevel } from '../level/useLevel';
import { MusicButton } from '../music/MusicButton';
import type { ScreenId } from '../navigation/screens';
import styles from './Hud.module.css';

interface HudProps {
  readonly screen: ScreenId;
  readonly onOpenHouse: () => void;
}

/**
 * Top bar: your level and where you are on the left, your resources and the music switch on
 * the right.
 */
export function Hud({ screen, onOpenHouse }: HudProps) {
  const wallet = useGameState((state) => state.wallet);
  // the level changes only when a session ends, so in focus mode its badge steps aside
  const studying = useGameState((state) => state.session !== null);

  return (
    <header className={styles.hud}>
      <div className={styles.left}>
        {!studying && <LevelButton />}
        <HudStatus screen={screen} onOpenHouse={onOpenHouse} />
      </div>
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
        <span className={styles.label}>{running ? pl.hud.focus : pl.hud.onBreak}</span>
      </span>
    );
  }
  if (screen === 'house') {
    return (
      <span className={cx(styles.pill, styles.status)}>
        <span className={styles.label}>{pl.houseName}</span>
      </span>
    );
  }
  return (
    <button type="button" className={cx(styles.pill, styles.houseButton)} onClick={onOpenHouse}>
      <LineIcon name="house" size={20} />
      {pl.hud.house}
    </button>
  );
}

/** The player's level, ringed by the way to the next one; it opens the level window. */
function LevelButton() {
  const level = useLevel();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className={styles.levelButton}
        aria-label={pl.level.badge(level.level)}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        {/* the key restarts the "pop" animation when a new level is reached */}
        <LevelBadge
          key={level.level}
          className={styles.levelBadge}
          level={level.level}
          progress={levelFraction(level)}
          size={44}
        />
      </button>
      <LevelSheet open={open} level={level} onClose={() => setOpen(false)} />
    </>
  );
}
