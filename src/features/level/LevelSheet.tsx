import { useId } from 'react';
import {
  FULL_STUDY_PER_DAY,
  MAX_STUDY_PER_DAY,
  XP_SOURCES,
  xpForLevel,
  type PlayerLevel,
} from '../../domain/level';
import { pl } from '../../i18n/pl';
import { Plaque } from '../../ui/Plaque';
import { Sheet } from '../../ui/Sheet';
import { LevelBadge } from './LevelBadge';
import { XpSourceIcon } from './LevelIcons';
import styles from './LevelSheet.module.css';
import { levelFraction } from './useLevel';

interface LevelSheetProps {
  readonly open: boolean;
  readonly level: PlayerLevel;
  readonly onClose: () => void;
}

/**
 * The player's level, in the framed window: how far to the next level, what today brought,
 * where all the points came from (with the rules and their limits) and the latest level-ups.
 */
export function LevelSheet({ open, level, onClose }: LevelSheetProps) {
  const fraction = levelFraction(level);
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={pl.level.title}
      description={pl.level.description}
      closeLabel={pl.common.close}
      look="framed"
      art={<LevelBadge level={level.level} progress={fraction} look="medal" size={96} />}
    >
      <Plaque
        title={pl.level.plaqueTitle(level.level)}
        text={pl.level.plaqueText(level.xp, level.to, level.level + 1)}
        progress={{ fraction, label: pl.level.progressLabel }}
      />
      <Today level={level} />
      <Sources level={level} />
      <LevelUps level={level} />
      <p className={styles.fairPlay}>{pl.level.fairPlay}</p>
    </Sheet>
  );
}

/** Points earned today, and how further study counts today (the daily limits). */
function Today({ level }: { readonly level: PlayerLevel }) {
  const titleId = useId();
  const { xp, studiedMs, rate } = level.today;
  let note: string;
  if (rate === 'full') note = pl.level.rate.full(FULL_STUDY_PER_DAY - studiedMs);
  else if (rate === 'half') note = pl.level.rate.half(MAX_STUDY_PER_DAY - studiedMs);
  else note = pl.level.rate.none;
  return (
    <section className={styles.today} aria-labelledby={titleId}>
      <h3 id={titleId} className={styles.todayTitle}>
        {pl.level.todayTitle}
      </h3>
      <p className={styles.todayXp}>{pl.level.todayXp(xp)}</p>
      <p className={styles.todayNote}>{note}</p>
    </section>
  );
}

/** Every kind of experience: its rule and what it has brought so far. */
function Sources({ level }: { readonly level: PlayerLevel }) {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId}>
      <h3 id={titleId} className={styles.groupTitle}>
        {pl.level.sourcesTitle}
      </h3>
      <ul className={styles.sources}>
        {XP_SOURCES.map((source) => {
          const copy = pl.level.sources[source];
          return (
            <li key={source} className={styles.source}>
              <span className={styles.sourceIcon}>
                <XpSourceIcon source={source} size={36} />
              </span>
              <p className={styles.sourceName}>{copy.name}</p>
              <p className={styles.sourcePoints}>{pl.level.points(level.bySource[source])}</p>
              <p className={styles.sourceRule}>{copy.rule}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** The latest levels reached, newest first. */
function LevelUps({ level }: { readonly level: PlayerLevel }) {
  const titleId = useId();
  const latest = level.reached.slice(-5).reverse();
  return (
    <section aria-labelledby={titleId}>
      <h3 id={titleId} className={styles.groupTitle}>
        {pl.level.reachedTitle}
      </h3>
      {latest.length === 0 ? (
        <p className={styles.note}>{pl.level.firstLevelUp(xpForLevel(2))}</p>
      ) : (
        <ul className={styles.levelUps}>
          {latest.map(({ level: reached, at }) => (
            <li key={reached} className={styles.levelUp}>
              <LevelBadge level={reached} progress={1} look="medal" size={32} />
              <span className={styles.levelUpName}>{pl.level.reached(reached)}</span>
              <span className={styles.levelUpDate}>{pl.level.reachedOn(at)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
