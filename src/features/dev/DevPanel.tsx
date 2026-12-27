import { useState } from 'react';
import { MINUTE } from '../../domain/time';
import { pl } from '../../i18n/pl';
import { useGameActions, useGameState } from '../../state/react/gameContext';
import { cx } from '../../ui/cx';
import { cycleDaylightOverride, useDaylightOverride } from '../daylight/daylightOverride';
import { TestRooms } from '../expedition/TestRooms';
import styles from './DevPanel.module.css';

/** Shortcuts for testing the game without waiting: skip time, preview the streak, reset. */
export function DevPanel() {
  const actions = useGameActions();
  const hasSession = useGameState((state) => state.session !== null);
  const [open, setOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [roomOpen, setRoomOpen] = useState(false);
  const daylight = useDaylightOverride();

  const reset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    actions.dev.reset();
    setConfirmReset(false);
  };

  return (
    <div className={styles.dev}>
      <button
        type="button"
        className={styles.toggle}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        {pl.dev.toggle}
      </button>
      {open && (
        <div className={styles.panel} role="group" aria-label={pl.dev.title}>
          <p className={styles.title}>{pl.dev.title}</p>
          <div className={styles.row}>
            <button
              type="button"
              disabled={!hasSession}
              onClick={() => actions.dev.addStudyTime(5 * MINUTE)}
            >
              {pl.dev.add5}
            </button>
            <button
              type="button"
              disabled={!hasSession}
              onClick={() => actions.dev.addStudyTime(30 * MINUTE)}
            >
              {pl.dev.add30}
            </button>
          </div>
          <button type="button" onClick={() => setRoomOpen(true)}>
            {pl.lab.devButton}
          </button>
          <button type="button" onClick={() => actions.dev.addKeys(10)}>
            {pl.dev.keys}
          </button>
          <button
            type="button"
            onClick={() => {
              actions.dev.addKeys(3, 'rare');
              actions.dev.addKeys(2, 'epic');
              actions.dev.addKeys(1, 'legendary');
            }}
          >
            {pl.dev.rareKeys}
          </button>
          <button type="button" onClick={() => actions.dev.restoreKeeper()}>
            {pl.dev.keeper}
          </button>
          <button type="button" onClick={() => actions.dev.simulateStreak(6)}>
            {pl.dev.streak}
          </button>
          <button type="button" onClick={cycleDaylightOverride}>
            {pl.dev.daylight(pl.dev.daylightModes[daylight])}
          </button>
          <button type="button" className={cx(confirmReset && styles.danger)} onClick={reset}>
            {confirmReset ? pl.dev.resetConfirm : pl.dev.reset}
          </button>
          <p className={styles.note}>{pl.dev.note}</p>
        </div>
      )}
      <TestRooms open={roomOpen} onClose={() => setRoomOpen(false)} />
    </div>
  );
}
