/** Joins class names and skips empty ones: `cx(styles.tab, active && styles.active)`. */
export function cx(...names: ReadonlyArray<string | false | null | undefined>): string {
  return names.filter(Boolean).join(' ');
}
