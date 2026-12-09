import { useMemo } from 'react';
import type { SalonSceneProps } from '../../render/scenes/salon';
import { useGameState } from '../../state/react/gameContext';
import { useOpenPlansToday } from '../calendar/useTodayPlans';
import { usePufek } from '../creature/usePufek';
import { useDaylight } from '../daylight/useDaylight';
import { useStreak } from '../streak/useStreak';
import { useClockFace } from './useClockFace';
import { salonSceneProps } from './salonView';

/** The salon picture for the current game state (also shown inside the house map). */
export function useSalonScene(): SalonSceneProps {
  const session = useGameState((state) => state.session);
  const { fireLevel } = useStreak();
  const clock = useClockFace();
  const daylight = useDaylight();
  const openToday = useOpenPlansToday();
  const pufek = usePufek();
  return useMemo(
    () => ({ ...salonSceneProps(session, fireLevel, clock, daylight, openToday), creature: pufek }),
    [session, fireLevel, clock, daylight, openToday, pufek],
  );
}
