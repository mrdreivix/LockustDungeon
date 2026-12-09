import {
  cycleProgress,
  KEY_EVERY,
  rewardsBetween,
  SKILL_POINT_EVERY,
} from '../../domain/rewards';
import { elapsedMs, isRunning, type ActiveSession } from '../../domain/session';
import { formatStopwatch } from '../../domain/time';
import { pl } from '../../i18n/pl';
import type { SessionResult } from '../../state/game';
import { useClock, useGameActions, useGameState } from '../../state/react/gameContext';
import { Button } from '../../ui/Button';
import { cx } from '../../ui/cx';
import { useDocumentTitle } from '../../ui/hooks/useDocumentTitle';
import { KeyIcon, StarIcon } from '../../ui/icons/GameIcons';
import { LineIcon } from '../../ui/icons/LineIcon';
import typography from '../../ui/typography.module.css';
import { KeyProgress } from './KeyProgress';
import styles from './StudyPanel.module.css';
import { useNow } from './useNow';

interface StudyPanelProps {
  readonly session: ActiveSession;
  readonly onFinished: (result: SessionResult) => void;
}

/** The stopwatch: time, upcoming rewards, pause/resume and finish. */
export function StudyPanel({ session, onFinished }: StudyPanelProps) {
  const actions = useGameActions();
  const clock = useClock();
  const totalStudyMs = useGameState((state) => state.totalStudyMs);
  const running = isRunning(session);
  const now = useNow(clock, running);

  const elapsed = elapsedMs(session, now);
  const lifetime = totalStudyMs + elapsed;
  const nextPoint = cycleProgress(lifetime, SKILL_POINT_EVERY);
  const nextKey = cycleProgress(lifetime, KEY_EVERY);
  const earned = rewardsBetween(totalStudyMs, lifetime);
  const time = formatStopwatch(elapsed);

  useDocumentTitle(running ? pl.study.titleRunning(time) : pl.study.titlePaused(time));

  const finish = () => {
    const result = actions.finishStudy();
    if (result) onFinished(result);
  };

  return (
    <div className={styles.panel}>
      <div>
        <p className={typography.eyebrow}>
          {running ? pl.study.eyebrowRunning : pl.study.eyebrowPaused}
        </p>
        <h1 className={styles.topic}>{session.description || pl.salon.noDescription}</h1>
      </div>

      <div className={styles.timeRow}>
        <p className={cx(styles.time, !running && styles.paused)} role="timer">
          {time}
        </p>
        <dl className={styles.next}>
          <div>
            <dt>{pl.study.nextPoint}</dt>
            <dd>{formatStopwatch(nextPoint.remainingMs)}</dd>
          </div>
          <div>
            <dt>{pl.study.nextKey}</dt>
            <dd>{formatStopwatch(nextKey.remainingMs)}</dd>
          </div>
        </dl>
      </div>

      <KeyProgress fraction={nextKey.fraction} />

      <p className={styles.earned}>
        {pl.study.earned}
        <span className={styles.earnedItem}>
          <StarIcon size={20} />
          <span className="sr-only">{pl.hud.skillPoints}:</span>
          {earned.skillPoints}
        </span>
        <span className={styles.earnedItem}>
          <KeyIcon size={20} />
          <span className="sr-only">{pl.hud.keys}:</span>
          {earned.keys}
        </span>
      </p>

      {!running && <p className={styles.hint}>{pl.study.pausedHint}</p>}

      <div className={styles.actions}>
        {running ? (
          <Button onClick={actions.pauseStudy}>
            <LineIcon name="pause" size={20} />
            {pl.study.pause}
          </Button>
        ) : (
          <Button variant="primary" onClick={actions.resumeStudy}>
            <LineIcon name="play" size={20} />
            {pl.study.resume}
          </Button>
        )}
        <Button variant="dark" onClick={finish}>
          <LineIcon name="stop" size={18} />
          {pl.study.finish}
        </Button>
      </div>
    </div>
  );
}
