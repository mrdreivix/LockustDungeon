import type { PlanKind } from '../../domain/planner';
import { CapDoodle, CatDoodle, CupDoodle, FlagDoodle, PencilDoodle, StarDoodle } from './Doodles';

interface PlanKindDoodleProps {
  readonly kind: PlanKind;
  /** A done task shows a cup instead of its star. */
  readonly done?: boolean;
  readonly size?: number;
  readonly className?: string;
}

/**
 * The doodle that stands for a kind of plan: a star for a task, a cat's face for a meeting, a
 * graduation cap for an exam, a pencil for a test and a flag for another event.
 */
export function PlanKindDoodle({ kind, done = false, size, className }: PlanKindDoodleProps) {
  switch (kind) {
    case 'meeting':
      return <CatDoodle size={size} className={className} />;
    case 'exam':
      return <CapDoodle size={size} className={className} />;
    case 'test':
      return <PencilDoodle size={size} className={className} />;
    case 'event':
      return <FlagDoodle size={size} className={className} />;
    case 'task':
      return done ? (
        <CupDoodle size={size} className={className} />
      ) : (
        <StarDoodle size={size} className={className} />
      );
  }
}
