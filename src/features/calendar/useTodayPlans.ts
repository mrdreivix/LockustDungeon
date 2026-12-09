import { useMemo } from 'react';
import { dayPlans, openPlans, plansOn } from '../../domain/planner';
import { dayKeyOf } from '../../domain/time';
import { useClock, useGameState } from '../../state/react/gameContext';

/** How many things planned for today are not ticked off yet (the salon calendar's reminder). */
export function useOpenPlansToday(): number {
  const planner = useGameState((state) => state.planner);
  const clock = useClock();
  const today = dayKeyOf(clock.now());
  return useMemo(() => openPlans(dayPlans(plansOn(planner, today))), [planner, today]);
}
