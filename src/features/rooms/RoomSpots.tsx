import type { ReactNode } from 'react';
import type { Size } from '../../render/core/fit';
import { cx } from '../../ui/cx';
import type { Rect } from '../../render/core/scene';
import { overlayRect } from '../../ui/overlayRect';
import styles from './RoomSpots.module.css';

interface PictureSpotProps {
  /** The thing's place in the scene. */
  readonly rect: Rect;
  readonly scene: Size;
  /** What the spot opens, for screen readers — e.g. "Kocioł – mikstury". */
  readonly label: string;
  /** The short name on the tag (a bare spot has no tag). */
  readonly name?: string;
  readonly icon?: ReactNode;
  readonly onOpen: () => void;
  /** The mouse pointer came over the spot (`true`) or left it: the scene lights the thing up. */
  readonly onHover: (pointed: boolean) => void;
  /** Keyboard focus came to the spot or left it — lit up the same way. */
  readonly onFocusChange: (focused: boolean) => void;
  /** Without the tag, for places marked well enough by the picture itself (a map's floors). */
  readonly bare?: boolean;
  /**
   * Where the middle of the tag goes, as fractions of the spot's width and height: the
   * middle of the bottom edge unless something (Pufek's head, say) is in the way there.
   */
  readonly tagAt?: readonly [number, number];
  /** False when the spot does something else than open a dialog (says hello, leads on). */
  readonly opensDialog?: boolean;
  /** A small count on the tag (things to do today…); the label says it for screen readers. */
  readonly badge?: string;
}

/** A tappable thing in a room's picture (the cauldron, the medal board…) with a small tag. */
export function PictureSpot({
  rect,
  scene,
  label,
  name,
  icon,
  onOpen,
  onHover,
  onFocusChange,
  bare = false,
  tagAt = [0.5, 1],
  opensDialog = true,
  badge,
}: PictureSpotProps) {
  const [tagX, tagY] = tagAt;
  return (
    <button
      type="button"
      className={cx(styles.spot, bare && styles.bare)}
      style={{
        ...overlayRect(rect, scene),
        ['--tag-x' as string]: `${tagX * 100}%`,
        ['--tag-y' as string]: `${tagY * 100}%`,
      }}
      aria-label={label}
      aria-haspopup={opensDialog ? 'dialog' : undefined}
      onClick={onOpen}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') onHover(true);
      }}
      onPointerLeave={() => onHover(false)}
      onFocus={(event) => {
        if (event.currentTarget.matches(':focus-visible')) onFocusChange(true);
      }}
      onBlur={() => onFocusChange(false)}
    >
      {!bare && (
        <span className={styles.tag}>
          {icon}
          {name}
          {badge && (
            <span className={styles.badge} aria-hidden="true">
              {badge}
            </span>
          )}
        </span>
      )}
    </button>
  );
}

interface PanelActionProps {
  readonly icon: ReactNode;
  readonly name: string;
  readonly hint: string;
  readonly onOpen: () => void;
  /** Shut for now (faded, and `onOpen` only says why). */
  readonly locked?: boolean;
}

/** The same thing as a button on the room's panel, for players who don't tap the picture. */
export function PanelAction({ icon, name, hint, onOpen, locked = false }: PanelActionProps) {
  return (
    <button
      type="button"
      className={cx(styles.action, locked && styles.actionLocked)}
      aria-haspopup={locked ? undefined : 'dialog'}
      aria-disabled={locked || undefined}
      onClick={onOpen}
    >
      {icon}
      <span className={styles.actionText}>
        <span className={styles.actionName}>{name}</span>{' '}
        <span className={styles.actionHint}>{hint}</span>
      </span>
    </button>
  );
}
