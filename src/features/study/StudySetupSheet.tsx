import { useId, useMemo, useState, type FormEvent } from 'react';
import { DESCRIPTION_MAX_LENGTH, recentDescriptions } from '../../domain/history';
import { pl } from '../../i18n/pl';
import { useGameActions, useGameState } from '../../state/react/gameContext';
import { Button } from '../../ui/Button';
import { cx } from '../../ui/cx';
import { KeyIcon, StarIcon } from '../../ui/icons/GameIcons';
import { Sheet } from '../../ui/Sheet';
import styles from './sheets.module.css';

interface StudySetupSheetProps {
  readonly open: boolean;
  readonly onClose: () => void;
}

/** "What are you working on?" — the description is saved with the session for the history. */
export function StudySetupSheet({ open, onClose }: StudySetupSheetProps) {
  return (
    <Sheet open={open} onClose={onClose} title={pl.setup.title} description={pl.setup.description}>
      <SetupForm onClose={onClose} />
    </Sheet>
  );
}

function SetupForm({ onClose }: { readonly onClose: () => void }) {
  const actions = useGameActions();
  const history = useGameState((state) => state.history);
  const recent = useMemo(() => recentDescriptions(history, 4), [history]);
  const [text, setText] = useState('');
  const inputId = useId();
  // Typing right away is handy with a keyboard; on phones it would cover the sheet.
  const autofocus = useMemo(() => window.matchMedia('(pointer: fine)').matches, []);

  const start = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    actions.startStudy(text);
    onClose();
  };

  return (
    <form className={styles.form} onSubmit={start}>
      <div className={styles.field}>
        <label htmlFor={inputId} className={styles.label}>
          {pl.setup.label}
        </label>
        <input
          id={inputId}
          className={styles.input}
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={pl.setup.placeholder}
          maxLength={DESCRIPTION_MAX_LENGTH}
          autoComplete="off"
          enterKeyHint="go"
          data-autofocus={autofocus || undefined}
        />
      </div>

      {recent.length > 0 && (
        <div className={styles.field}>
          <p className={styles.label}>{pl.setup.recent}</p>
          <div className={styles.chips}>
            {recent.map((description) => (
              <button
                key={description}
                type="button"
                className={cx(styles.chip, text === description && styles.chipActive)}
                aria-pressed={text === description}
                onClick={() => setText(description)}
              >
                {description}
              </button>
            ))}
          </div>
        </div>
      )}

      <p className={styles.rules}>
        <span className={styles.ruleIcons} aria-hidden="true">
          <StarIcon size={20} />
          <KeyIcon size={20} />
        </span>
        {pl.setup.rules}
      </p>

      <div className={styles.actions}>
        <Button onClick={onClose}>{pl.common.cancel}</Button>
        <Button type="submit" variant="primary">
          {pl.setup.start}
        </Button>
      </div>
    </form>
  );
}
