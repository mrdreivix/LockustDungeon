import { useEffect, useRef, useState } from 'react';
import { BASE_STRENGTH } from '../../domain/expedition/fight';
import { pl } from '../../i18n/pl';
import expedition from '../expedition/Expedition.module.css';
import { GolemFight } from '../expedition/GolemFight';

interface KeeperFightProps {
  readonly open: boolean;
  /** The fight is over or left: `won` when Klucznik is beaten. */
  readonly onDone: (won: boolean) => void;
}

/**
 * Klucznik's fight, over the whole screen: the guardians' clicker as a lesson (GolemFight with
 * `lesson`), in the same kind of window as the dungeons' test rooms. Every opening starts it
 * anew, from his intro.
 */
export function KeeperFight({ open, onDone }: KeeperFightProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  // a new fight every time the window opens: its own seed, so his runes and orbs differ
  const [seed, setSeed] = useState(0);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) {
      setSeed(Date.now() >>> 0);
      element.showModal();
    } else if (!open && element.open) {
      element.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialog}
      className={expedition.dialog}
      aria-label={pl.keeper.dialog}
      // Escape pauses the fight or closes its windows (GolemFight listens), never this window
      onCancel={(event) => event.preventDefault()}
    >
      {open && seed !== 0 && (
        <GolemFight
          key={seed}
          lesson
          seed={seed}
          strength={BASE_STRENGTH}
          agility={0}
          comboMs={0}
          onDone={({ levelsWon }) => onDone(levelsWon > 0)}
        />
      )}
    </dialog>
  );
}
