import { useEffect, useId, useRef, type ReactNode } from 'react';
import { LineIcon } from './icons/LineIcon';
import styles from './Sheet.module.css';

interface SheetProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly title: string;
  readonly description?: string;
  /**
   * Adds a close button next to the title, for long sheets whose own buttons sit far down.
   * It takes the focus when the sheet opens, so the sheet opens scrolled to the top.
   */
  readonly closeLabel?: string;
  /** Rendered only while open, so forms inside start fresh every time. */
  readonly children: ReactNode;
}

/**
 * Bottom sheet on top of the native `<dialog>`: focus trapping, Esc and the
 * inert background come from the browser. An element marked `data-autofocus`
 * receives focus when the sheet opens.
 */
export function Sheet({ open, onClose, title, description, closeLabel, children }: SheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className={styles.sheet}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose(); // click on the backdrop
      }}
    >
      {open && (
        <div className={styles.content}>
          <div className={styles.header}>
            <h2 id={titleId} className={styles.title}>
              {title}
            </h2>
            {closeLabel && (
              <button
                type="button"
                className={styles.close}
                aria-label={closeLabel}
                data-autofocus
                onClick={onClose}
              >
                <LineIcon name="close" size={20} />
              </button>
            )}
          </div>
          {description && (
            <p id={descriptionId} className={styles.description}>
              {description}
            </p>
          )}
          {children}
        </div>
      )}
    </dialog>
  );
}
