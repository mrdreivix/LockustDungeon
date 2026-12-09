import { useId, useState, type FormEvent } from 'react';
import { getAchievement } from '../../domain/achievements';
import { DESCRIPTION_MAX_LENGTH } from '../../domain/history';
import { NOTE_MIN_SESSION } from '../../domain/level';
import { cycleProgress, hasRewards, SKILL_POINT_EVERY } from '../../domain/rewards';
import { fireLevelFor } from '../../domain/streak';
import { formatStopwatch } from '../../domain/time';
import { formatDuration } from '../../i18n/format';
import { pl } from '../../i18n/pl';
import type { SessionResult } from '../../state/game';
import { useGameActions } from '../../state/react/gameContext';
import { Button } from '../../ui/Button';
import { FlameIcon, KeyIcon, StarIcon } from '../../ui/icons/GameIcons';
import { LineIcon } from '../../ui/icons/LineIcon';
import { Sheet } from '../../ui/Sheet';
import { MedalIcon } from '../chronicle/MedalIcon';
import { LevelBadge } from '../level/LevelBadge';
import { levelFraction, useLevel } from '../level/useLevel';
import styles from './sheets.module.css';

interface SessionSummarySheetProps {
  readonly result: SessionResult | null;
  readonly onClose: () => void;
}

/** After a session: rewards, the fire and a chance to describe what was done. */
export function SessionSummarySheet({ result, onClose }: SessionSummarySheetProps) {
  const saved = result?.entry != null;
  return (
    <Sheet
      open={result !== null}
      onClose={onClose}
      title={saved ? pl.summary.titleSaved : pl.summary.titleShort}
      description={result ? pl.summary.duration(formatDuration(result.durationMs)) : undefined}
    >
      {result && (
        <SummaryContent key={result.entry?.id ?? 'too-short'} result={result} onClose={onClose} />
      )}
    </Sheet>
  );
}

interface SummaryContentProps {
  readonly result: SessionResult;
  readonly onClose: () => void;
}

function SummaryContent({ result, onClose }: SummaryContentProps) {
  const actions = useGameActions();
  const [note, setNote] = useState(result.entry?.description ?? '');
  const noteId = useId();
  const { entry, rewards, streakBefore, streakAfter, unlockedRooms, newAchievements } = result;
  const [firstAchievement] = newAchievements;
  const level = useLevel();

  if (!entry) {
    return (
      <>
        <p className={styles.text}>{pl.summary.shortText}</p>
        <Button variant="primary" size="large" block onClick={onClose}>
          {pl.common.ok}
        </Button>
      </>
    );
  }

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    actions.renameEntry(entry.id, note);
    onClose();
  };

  return (
    <form className={styles.form} onSubmit={save}>
      {hasRewards(rewards) ? (
        <ul className={styles.rewards}>
          {rewards.skillPoints > 0 && (
            <li className={styles.reward}>
              <StarIcon size={36} />
              <span className={styles.rewardValue}>+{rewards.skillPoints}</span>{' '}
              <span className={styles.rewardLabel}>
                {pl.summary.pointsLabel(rewards.skillPoints)}
              </span>
            </li>
          )}
          {rewards.keys > 0 && (
            <li className={styles.reward}>
              <KeyIcon size={36} />
              <span className={styles.rewardValue}>+{rewards.keys}</span>{' '}
              <span className={styles.rewardLabel}>{pl.summary.keysLabel(rewards.keys)}</span>
            </li>
          )}
        </ul>
      ) : (
        <p className={styles.text}>
          {pl.summary.noRewards(
            formatStopwatch(cycleProgress(result.totalStudyMs, SKILL_POINT_EVERY).remainingMs),
          )}
        </p>
      )}

      {result.level.xpGained > 0 && (
        <p className={result.level.after > result.level.before ? styles.levelUp : styles.level}>
          <LevelBadge
            level={level.level}
            progress={levelFraction(level)}
            look="medal"
            size={result.level.after > result.level.before ? 44 : 36}
          />
          <span className={styles.levelText}>
            {result.level.after > result.level.before && (
              <strong className={styles.levelNews}>{pl.level.levelUp(result.level.after)}</strong>
            )}
            <span>
              {pl.level.gained(result.level.xpGained)} ·{' '}
              {pl.level.toNext(level.to - level.xp, level.level + 1)}
            </span>
          </span>
        </p>
      )}

      {unlockedRooms.length > 0 && (
        <p className={styles.newRoom}>
          <LineIcon name="house" size={22} />
          {pl.summary.newRooms(unlockedRooms.map((room) => pl.rooms[room].name))}
        </p>
      )}

      {firstAchievement && (
        <p className={styles.newAchievement}>
          <MedalIcon group={getAchievement(firstAchievement).group} earned size={34} />
          {pl.summary.newAchievements(newAchievements.map((id) => pl.achievements.items[id].name))}
        </p>
      )}

      {streakAfter > 0 && (
        <p className={styles.streak}>
          <FlameIcon level={fireLevelFor(streakAfter)} size={28} />
          {streakAfter > streakBefore
            ? pl.summary.streakUp(streakAfter)
            : pl.summary.streak(streakAfter)}
        </p>
      )}

      <div className={styles.field}>
        <label htmlFor={noteId} className={styles.label}>
          {pl.summary.noteLabel}
        </label>
        <textarea
          id={noteId}
          className={styles.textarea}
          rows={2}
          value={note}
          maxLength={DESCRIPTION_MAX_LENGTH}
          onChange={(event) => setNote(event.target.value)}
        />
        <p className={styles.hint}>
          {pl.summary.savedHint}
          {entry.description === '' && entry.durationMs >= NOTE_MIN_SESSION && (
            <> {pl.level.noteHint}</>
          )}
        </p>
      </div>

      <Button type="submit" variant="primary" size="large" block>
        {pl.common.done}
      </Button>
    </form>
  );
}
