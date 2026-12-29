import {
  useEffect,
  useId,
  useRef,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type ReactNode,
  type Ref,
  type RefObject,
} from 'react';
import { addDays, type DayKey } from '../../domain/time';
import { pl } from '../../i18n/pl';
import { cx } from '../../ui/cx';
import { usePrefersReducedMotion } from '../../ui/hooks/usePrefersReducedMotion';
import { LineIcon, type LineIconName } from '../../ui/icons/LineIcon';
import chestUrl from '../../assets/book/chest-cards.webp';
import hourglassUrl from '../../assets/book/hourglass.webp';
import iconBulb from '../../assets/book/icon-bulb.webp';
import iconCards from '../../assets/book/icon-cards.webp';
import iconChart from '../../assets/book/icon-chart.webp';
import iconHourglass from '../../assets/book/icon-hourglass.webp';
import iconNotepad from '../../assets/book/icon-notepad.webp';
import iconPin from '../../assets/book/icon-pin.webp';
import iconQuill from '../../assets/book/icon-quill.webp';
import notebookUrl from '../../assets/book/notebook-quill.webp';
import type { BookRequest } from './bookContext';
import { BookIcon, type BookIconName } from './BookIcon';
import styles from './BookParts.module.css';

/*
 * The pieces the pages of the alchemist's book are made of: banners, cards, leather buttons,
 * progress bars and form fields, in ink on parchment. The banners, buttons and little pictures
 * are pieces of the player's second design (art/v47), the sheets of parchment and the things
 * lying on them of the third (art/v48).
 */

/** A page's heading in engraved capitals, written in the page's banner of night sky. */
export function PageHeading({ title, sub }: { readonly title: string; readonly sub?: string }) {
  return (
    <header className={styles.pageHeading}>
      <div className={styles.banner}>
        {/* the sky's lights: the moon and the sun brighten under the pointer (the left page's
            banner), shooting stars cross the sky now and then (the right one's) */}
        <span className={styles.moon} aria-hidden="true" />
        <span className={styles.sun} aria-hidden="true" />
        <span className={styles.shootingStar} aria-hidden="true" />
        <span className={cx(styles.shootingStar, styles.starOnHover)} aria-hidden="true" />
        {/* a long title is written smaller, to stay between the pictures at the banner's ends */}
        <h3 className={styles.pageTitle} style={{ '--letters': title.length } as CSSProperties}>
          {title}
        </h3>
      </div>
      {sub && <p className={styles.pageSub}>{sub}</p>}
    </header>
  );
}

/** The little pictures painted in the player's design. */
const PAINTED = {
  bulb: iconBulb,
  cards: iconCards,
  hourglass: iconHourglass,
  notebook: iconNotepad,
  pin: iconPin,
  progress: iconChart,
  quill: iconQuill,
} as const;

export type PaintedIconName = keyof typeof PAINTED;

function isPainted(name: string): name is PaintedIconName {
  return name in PAINTED;
}

/** One of the painted pictures, as tall as asked (its width follows its proportions). */
export function PaintedIcon({
  name,
  size,
  className,
}: {
  readonly name: PaintedIconName;
  readonly size: number;
  readonly className?: string;
}) {
  return (
    <img
      src={PAINTED[name]}
      alt=""
      aria-hidden="true"
      draggable={false}
      className={cx(styles.painted, className)}
      style={{ height: size }}
    />
  );
}

/**
 * How a card is set on the page (after the player's third design): a light sheet with torn
 * edges, two such sheets one on the other, or the big sheet held by bronze brackets and sealed
 * with wax (today's tasks).
 */
export type CardFrame = 'torn' | 'double' | 'sealed';

const FRAMES: Readonly<Record<CardFrame, string | undefined>> = {
  torn: styles.torn,
  double: styles.double,
  sealed: styles.sealed,
};

/** Little things lying on a card, from the same design (they react to the pointer). */
const DECOR = {
  chest: { src: chestUrl, className: styles.chest, card: styles.withChest },
  hourglass: { src: hourglassUrl, className: styles.hourglass, card: styles.withHourglass },
  notebook: { src: notebookUrl, className: styles.notebookArt, card: styles.withNotebook },
} as const;

export type CardDecor = keyof typeof DECOR;

interface CardProps {
  /** A painted picture where the design has one, else a drawn one; none on a tag. */
  readonly icon?: BookIconName | PaintedIconName;
  readonly title: string;
  readonly frame?: CardFrame;
  /** The title on a leather tag (with a rune medallion) instead of in plain capitals. */
  readonly tag?: boolean;
  readonly decor?: CardDecor;
  /** Next to the title on the right, e.g. "2/4 ukończone". */
  readonly meta?: ReactNode;
  readonly className?: string;
  readonly children: ReactNode;
}

/** A card on the page, with a small picture and a title in capitals. */
export function Card({
  icon,
  title,
  frame = 'torn',
  tag = false,
  decor,
  meta,
  className,
  children,
}: CardProps) {
  const titleId = useId();
  return (
    <section
      className={cx(styles.card, FRAMES[frame], decor && DECOR[decor].card, className)}
      aria-labelledby={titleId}
    >
      {decor && (
        <span className={cx(styles.decor, DECOR[decor].className)} aria-hidden="true">
          <img src={DECOR[decor].src} alt="" draggable={false} />
        </span>
      )}
      <div className={styles.cardHead}>
        {!tag &&
          icon &&
          (isPainted(icon) ? (
            <PaintedIcon name={icon} size={30} className={styles.cardIcon} />
          ) : (
            <BookIcon name={icon} size={24} className={styles.cardIcon} />
          ))}
        <h4 id={titleId} className={tag ? styles.tag : styles.cardTitle}>
          {title}
        </h4>
        {meta && <span className={styles.cardMeta}>{meta}</span>}
      </div>
      {children}
    </section>
  );
}

/** A heading inside a page ("Bardzo ważne", "Później"), with how many things are under it. */
export function SectionTitle({
  children,
  count,
  marker,
}: {
  readonly children: ReactNode;
  readonly count?: number;
  /** A coloured dot before the words, e.g. for the importance of tasks. */
  readonly marker?: string;
}) {
  return (
    <h4 className={styles.sectionTitle}>
      {marker && <span className={styles.marker} style={{ background: marker }} />}
      {children}
      {count !== undefined && <span className={styles.count}>{count}</span>}
    </h4>
  );
}

type ButtonVariant = 'plain' | 'gold' | 'ghost';

interface BookButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly icon?: LineIconName;
  readonly variant?: ButtonVariant;
  readonly small?: boolean;
  readonly wide?: boolean;
  readonly buttonRef?: Ref<HTMLButtonElement>;
}

export function BookButton({
  icon,
  variant = 'plain',
  small = false,
  wide = false,
  className,
  children,
  buttonRef,
  type = 'button',
  ...rest
}: BookButtonProps) {
  return (
    <button
      ref={buttonRef}
      type={type}
      className={cx(
        styles.button,
        variant === 'gold' && styles.gold,
        variant === 'ghost' && styles.ghost,
        small && styles.small,
        wide && styles.wide,
        className,
      )}
      {...rest}
    >
      {icon && <LineIcon name={icon} size={small ? 15 : 17} />}
      {children}
    </button>
  );
}

/** A small round button with only an icon; the label is for screen readers and the tooltip. */
export function IconButton({
  icon,
  label,
  onClick,
  danger = false,
  pressed,
}: {
  readonly icon: LineIconName;
  readonly label: string;
  readonly onClick: (fromKeyboard: boolean) => void;
  readonly danger?: boolean;
  readonly pressed?: boolean;
}) {
  return (
    <button
      type="button"
      className={cx(styles.iconButton, danger && styles.danger, pressed && styles.pressed)}
      aria-label={label}
      aria-pressed={pressed}
      title={label}
      onClick={(event) => onClick(event.detail === 0)}
    >
      <LineIcon name={icon} size={18} />
    </button>
  );
}

/** A gold bar that fills as things get done. */
export function ProgressBar({
  value,
  label,
  color,
}: {
  /** 0…1 */
  readonly value: number;
  readonly label: string;
  /** The fill, as two colours from top to bottom; gold when left out. */
  readonly color?: readonly [string, string];
}) {
  const percent = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <div
      className={styles.bar}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
    >
      <div
        className={styles.barFill}
        style={{
          width: `${percent}%`,
          ...(color && { background: `linear-gradient(180deg, ${color[0]}, ${color[1]})` }),
        }}
      />
    </div>
  );
}

/** A quiet handwritten hint where a list is empty. */
export function Empty({ children }: { readonly children: ReactNode }) {
  return <p className={styles.empty}>{children}</p>;
}

interface FieldProps {
  readonly label: string;
  readonly optional?: boolean;
  readonly children: (id: string) => ReactNode;
  readonly className?: string;
}

/** A label above whatever input `children` draws for the given id. */
export function Field({ label, optional = false, children, className }: FieldProps) {
  const id = useId();
  return (
    <div className={cx(styles.field, className)}>
      <label htmlFor={id} className={styles.label}>
        {label} {optional && <span className={styles.optional}>{pl.book.optional}</span>}
      </label>
      {children(id)}
    </div>
  );
}

export interface Choice<T extends string> {
  readonly value: T;
  readonly label: string;
  readonly icon?: ReactNode;
}

/** Radio buttons drawn as chips (an importance, a kind of date, a colour…). */
export function ChoiceGroup<T extends string>({
  label,
  choices,
  value,
  onChange,
  swatches = false,
}: {
  readonly label: string;
  readonly choices: readonly Choice<T>[];
  readonly value: T;
  readonly onChange: (value: T) => void;
  /** Only the icon shows (colour swatches); the words stay for screen readers. */
  readonly swatches?: boolean;
}) {
  const name = useId();
  const labelId = useId();
  return (
    <div className={styles.field}>
      <span id={labelId} className={styles.label}>
        {label}
      </span>
      <div className={styles.chips} role="radiogroup" aria-labelledby={labelId}>
        {choices.map((choice) => (
          <label
            key={choice.value}
            className={cx(
              styles.chip,
              swatches && styles.swatch,
              value === choice.value && styles.chipOn,
            )}
            title={swatches ? choice.label : undefined}
          >
            <input
              type="radio"
              name={name}
              value={choice.value}
              className={styles.chipInput}
              checked={value === choice.value}
              onChange={() => onChange(choice.value)}
            />
            {choice.icon}
            <span className={swatches ? 'sr-only' : undefined}>{choice.label}</span>
          </label>
        ))}
      </div>
    </div>
  );
}

/** A day, picked in the browser's date field or with one tap: today, tomorrow, in a week. */
export function DayField({
  label,
  value,
  onChange,
  today,
  required = true,
}: {
  readonly label: string;
  readonly value: DayKey | '';
  readonly onChange: (value: DayKey | '') => void;
  readonly today: DayKey;
  /** Without it, the field can be left empty (no day at all). */
  readonly required?: boolean;
}) {
  const quick = [
    { day: today, label: pl.book.quickDays.today },
    { day: addDays(today, 1), label: pl.book.quickDays.tomorrow },
    { day: addDays(today, 7), label: pl.book.quickDays.week },
  ];
  return (
    <Field label={label} optional={!required}>
      {(id) => (
        <div className={styles.dayRow}>
          <input
            id={id}
            type="date"
            className={cx(styles.input, styles.dateInput)}
            value={value}
            required={required}
            onChange={(event) => onChange(event.target.value)}
          />
          <div className={styles.quickDays}>
            {quick.map((option) => (
              <button
                key={option.label}
                type="button"
                className={cx(styles.quickDay, value === option.day && styles.quickDayOn)}
                aria-pressed={value === option.day}
                onClick={() => onChange(option.day)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </Field>
  );
}

/** The buttons at the end of a form: the main one, and "cancel" while editing. */
export function FormButtons({
  submit,
  disabled,
  onCancel,
}: {
  readonly submit: string;
  readonly disabled: boolean;
  readonly onCancel?: () => void;
}) {
  return (
    <div className={styles.formButtons}>
      {onCancel && (
        <BookButton variant="ghost" small onClick={onCancel}>
          {pl.book.cancel}
        </BookButton>
      )}
      <BookButton
        type="submit"
        variant="gold"
        icon={onCancel ? 'check' : 'plus'}
        disabled={disabled}
      >
        {submit}
      </BookButton>
    </div>
  );
}

/**
 * A form for writing something new, folded away behind a dashed "add" button so the list stays
 * in view; folded again with the cross in its corner.
 */
export function FoldingForm({
  open,
  onOpen,
  onClose,
  button,
  title,
  children,
}: {
  readonly open: boolean;
  readonly onOpen: () => void;
  readonly onClose: () => void;
  /** The words on the button, e.g. "Dodaj zadanie". */
  readonly button: string;
  readonly title: string;
  readonly children: ReactNode;
}) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const folded = useRef(false);
  useEffect(() => {
    // after folding the form, the focus goes back to the button that opens it
    if (!open && folded.current) buttonRef.current?.focus();
    folded.current = false;
  }, [open]);

  if (!open) {
    return (
      <BookButton
        buttonRef={buttonRef}
        icon="plus"
        wide
        className={styles.addButton}
        onClick={onOpen}
      >
        {button}
      </BookButton>
    );
  }
  return (
    <Card
      icon="pencil"
      title={title}
      meta={
        <span className={styles.fold}>
          <IconButton
            icon="close"
            label={pl.book.collapse}
            onClick={() => {
              folded.current = true;
              onClose();
            }}
          />
        </span>
      }
    >
      {children}
    </Card>
  );
}

/** "The book is full" under a form, when something could not be written down. */
export function FullNote({ show }: { readonly show: boolean }) {
  return show ? (
    <p className={styles.full} role="alert">
      {pl.book.full}
    </p>
  ) : null;
}

/**
 * Brings one thing on the page into view and lights it up for a moment — what the search found,
 * or what was picked on the first page. The thing carries `data-book-item` with its id.
 */
export function useReveal(id: string | null, nonce: number): void {
  const reducedMotion = usePrefersReducedMotion();
  useEffect(() => {
    if (!id) return;
    const frame = requestAnimationFrame(() => {
      const element = document.querySelector<HTMLElement>(`[data-book-item="${CSS.escape(id)}"]`);
      if (!element) return;
      element.scrollIntoView({ block: 'center', behavior: reducedMotion ? 'auto' : 'smooth' });
      element.focus({ preventScroll: true });
      element.classList.remove(FLASH);
      void element.offsetWidth; // restart the glow when the same thing is shown again
      element.classList.add(FLASH);
    });
    return () => cancelAnimationFrame(frame);
  }, [id, nonce, reducedMotion]);
}

/** Puts the cursor in the form when the book was opened to write something new. */
export function useFocusOnAdd(
  request: BookRequest | null,
  input: RefObject<HTMLInputElement | HTMLTextAreaElement | null>,
): void {
  const nonce = request?.kind === 'add' ? request.nonce : null;
  useEffect(() => {
    if (nonce === null) return;
    const element = input.current;
    if (!element) return;
    element.scrollIntoView({ block: 'center' });
    element.focus({ preventScroll: true });
  }, [nonce, input]);
}

/** Focuses a line of a list once it is drawn again (after editing it). */
export function focusItem(id: string): void {
  requestAnimationFrame(() =>
    document.querySelector<HTMLElement>(`[data-book-item="${CSS.escape(id)}"]`)?.focus(),
  );
}

const FLASH = styles.flash ?? 'flash';

export { styles as partStyles };
