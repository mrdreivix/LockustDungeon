import type { PlanKind } from '../../domain/planner';
import { CatDoodle, CupDoodle, StarDoodle } from './Doodles';

interface PlanKindDoodleProps {
  readonly kind: PlanKind;
  /** A done task shows a cup instead of its star. */
  readonly done?: boolean;
  readonly size?: number;
  readonly className?: string;
}

/** The doodle that stands for a task (a star) or a meeting (a cat's face). */
export function PlanKindDoodle({ kind, done = false, size, className }: PlanKindDoodleProps) {
  if (kind === 'meeting') return <CatDoodle size={size} className={className} />;
  return done ? (
    <CupDoodle size={size} className={className} />
  ) : (
    <StarDoodle size={size} className={className} />
  );
}
