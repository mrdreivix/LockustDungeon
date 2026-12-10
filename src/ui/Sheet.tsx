import { useEffect, useId, useRef, type ReactNode } from 'react';
import { cx } from './cx';
import { LineIcon } from './icons/LineIcon';
import styles from './Sheet.module.css';

/**
 * How a sheet looks: `plain` is the cream bottom sheet; `framed` is painted parchment in a
 * wooden frame with gold corners, a golden close button and sparkles by the title (the chest
 * window, after the player's design).
 */
export type SheetLook = 'plain' | 'framed';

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
  readonly look?: SheetLook;
  /** A picture beside the title and the description, e.g. the chest in the chest window. */
  readonly art?: ReactNode;
  /** Rendered only while open, so forms inside start fresh every time. */
  readonly children: ReactNode;
}

/**
 * Bottom sheet on top of the native `<dialog>`: focus trapping, Esc and the
 * inert background come from the browser. An element marked `data-autofocus`
 * receives focus when the sheet opens.
 */
export function Sheet({
  open,
  onClose,
  title,
  description,
  closeLabel,
  look = 'plain',
  art,
  children,
}: SheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const framed = look === 'framed';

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

  const heading = (
    <h2 id={titleId} className={styles.title}>
      {title}
    </h2>
  );
  const about = description && (
    <p id={descriptionId} className={styles.description}>
      {description}
    </p>
  );
  const close = closeLabel && (
    <button
      type="button"
      className={styles.close}
      aria-label={closeLabel}
      data-autofocus
      onClick={onClose}
    >
      {/* the framed close button is a painted coin with the cross on it */}
      {!framed && <LineIcon name="close" size={20} />}
    </button>
  );

  return (
    <dialog
      ref={dialogRef}
      className={cx(styles.sheet, framed && styles.framed)}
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
          {art ? (
            <div className={cx(styles.header, styles.withArt)}>
              <div className={styles.art} aria-hidden="true">
                {art}
              </div>
              <div className={styles.heading}>
                {heading}
                {about}
              </div>
              {close}
            </div>
          ) : (
            <>
              <div className={styles.header}>
                {heading}
                {close}
              </div>
              {about}
            </>
          )}
          {children}
        </div>
      )}
    </dialog>
  );
}
