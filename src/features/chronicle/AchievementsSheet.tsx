import { useId } from 'react';
import {
  ACHIEVEMENT_GROUPS,
  ACHIEVEMENTS,
  goalProgress,
  medalsOnBoard,
  type AchievementDefinition,
  type AchievementGroup,
  type ChronicleRecord,
} from '../../domain/achievements';
import { formatDate } from '../../i18n/format';
import { pl } from '../../i18n/pl';
import { cx } from '../../ui/cx';
import { Sheet } from '../../ui/Sheet';
import styles from './AchievementsSheet.module.css';
import { MedalIcon } from './MedalIcon';

interface AchievementsSheetProps {
  readonly open: boolean;
  readonly record: ChronicleRecord;
  readonly onClose: () => void;
}

/** The medal board up close: every achievement, earned (with its date) or with the way to it. */
export function AchievementsSheet({ open, record, onClose }: AchievementsSheetProps) {
  const earned = record.earnedAt.size;
  const total = ACHIEVEMENTS.length;
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={pl.achievements.title}
      description={pl.achievements.description}
      closeLabel={pl.common.close}
    >
      <div className={styles.summary}>
        <p className={styles.count}>{pl.achievements.summary(earned, total)}</p>
        <Bar fraction={earned / total} />
        <p className={styles.board}>{pl.achievements.board(medalsOnBoard(earned))}</p>
      </div>
      {ACHIEVEMENT_GROUPS.map((group) => (
        <AchievementGroupList key={group} group={group} record={record} />
      ))}
    </Sheet>
  );
}

function AchievementGroupList({
  group,
  record,
}: {
  readonly group: AchievementGroup;
  readonly record: ChronicleRecord;
}) {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId}>
      <h3 id={titleId} className={styles.groupTitle}>
        {pl.achievements.groups[group]}
      </h3>
      <ul className={styles.list}>
        {ACHIEVEMENTS.filter((achievement) => achievement.group === group).map((achievement) => (
          <AchievementCard key={achievement.id} achievement={achievement} record={record} />
        ))}
      </ul>
    </section>
  );
}

function AchievementCard({
  achievement,
  record,
}: {
  readonly achievement: AchievementDefinition;
  readonly record: ChronicleRecord;
}) {
  const { name, description } = pl.achievements.items[achievement.id];
  const earnedAt = record.earnedAt.get(achievement.id);
  const { current, target } = goalProgress(achievement.goal, record.stats);
  const progress = pl.achievements.progress(achievement.goal, current);
  return (
    <li className={cx(styles.card, earnedAt !== undefined && styles.earned)}>
      <MedalIcon group={achievement.group} earned={earnedAt !== undefined} size={50} />
      <div className={styles.text}>
        <h4 className={styles.name}>{name}</h4>
        <p className={styles.description}>{description}</p>
        {earnedAt !== undefined ? (
          <p className={styles.date}>{pl.achievements.earned(formatDate(earnedAt))}</p>
        ) : progress ? (
          <div className={styles.progress}>
            <Bar fraction={current / target} />
            <p className={styles.progressText}>{progress}</p>
          </div>
        ) : (
          <p className={styles.notYet}>{pl.achievements.notYet}</p>
        )}
      </div>
    </li>
  );
}

/** A thin progress bar; the text next to it says the same in words. */
function Bar({ fraction }: { readonly fraction: number }) {
  const percent = Math.round(Math.min(1, Math.max(0, fraction)) * 100);
  return (
    <div className={styles.track} aria-hidden="true">
      <div className={styles.fill} style={{ width: `${percent}%` }} />
    </div>
  );
}
