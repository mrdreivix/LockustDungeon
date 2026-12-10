import { useMemo, useState } from 'react';
import type { Focus } from '../../render/core/fit';
import { salonScene } from '../../render/scenes/salon';
import { SALON_BOOKS_SPOT, SALON_BOOKS_TAG } from '../../render/scenes/salonSpots';
import { SALON_CALENDAR_SPOT, SALON_CALENDAR_TAG } from '../../render/scenes/salonCalendar';
import { pl } from '../../i18n/pl';
import type { SessionResult } from '../../state/game';
import { useGameState } from '../../state/react/gameContext';
import { LineIcon } from '../../ui/icons/LineIcon';
import { SceneScreen } from '../../ui/SceneScreen';
import { BookDialog } from '../book/BookDialog';
import { useCardsDueToday } from '../book/useCardsDueToday';
import { CalendarSheet } from '../calendar/CalendarSheet';
import { useOpenPlansToday } from '../calendar/useTodayPlans';
import { PictureSpot } from '../rooms/RoomSpots';
import { SessionSummarySheet } from '../study/SessionSummarySheet';
import { StudyPanel } from '../study/StudyPanel';
import { StudySetupSheet } from '../study/StudySetupSheet';
import { SalonHome } from './SalonHome';
import { SalonSpotLayer } from './SalonSpotLayer';
import { useFireSound } from './useFireSound';
import { useMouseVoice } from './useMouseVoice';
import { useSpotSounds } from './useSpotSounds';
import { useSalonScene } from './useSalonScene';
import { useSpotFocus } from './useSpotFocus';

/**
 * The picture keeps one size (`steady`): the whole width of the room, and when it is cut,
 * a little more at the top than at the bottom.
 */
const SALON_FOCUS: Focus = { x: 0.5, y: 0.6 };

/**
 * The start screen: the salon with the fireplace and the study stopwatch. Things in the
 * picture react to the mouse pointer, or to a tap; the calendar on the mantel opens its pages,
 * and the books on the shelf open the alchemist's book.
 */
export function SalonScreen() {
  const session = useGameState((state) => state.session);
  const salon = useSalonScene();
  const { focuses, ...spots } = useSpotFocus();
  useFireSound(focuses);
  useMouseVoice(focuses);
  useSpotSounds(focuses, { daylight: salon.daylight, activity: salon.activity });
  const sceneProps = useMemo(() => ({ ...salon, focuses }), [salon, focuses]);
  const [setupOpen, setSetupOpen] = useState(false);
  const [summary, setSummary] = useState<SessionResult | null>(null);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const openToday = useOpenPlansToday();
  const pointCalendar = (on: boolean) => spots.point(on ? 'calendar' : null);
  const [bookOpen, setBookOpen] = useState(false);
  const cardsDue = useCardsDueToday();
  const pointBooks = (on: boolean) => spots.point(on ? 'books' : null);

  return (
    <>
      <SceneScreen
        scene={salonScene}
        sceneProps={sceneProps}
        label={`${pl.salon.scene[sceneProps.activity]} ${pl.common.outside(sceneProps.daylight)}`}
        focus={SALON_FOCUS}
        steady
        overlay={
          <>
            <SalonSpotLayer {...spots} atDesk={sceneProps.activity === 'studying'} />
            <PictureSpot
              rect={SALON_CALENDAR_SPOT}
              scene={salonScene}
              tagAt={SALON_CALENDAR_TAG}
              label={pl.calendar.spotLabel(openToday)}
              name={pl.calendar.spot}
              icon={<LineIcon name="calendar" size={17} />}
              badge={openToday > 0 ? String(openToday) : undefined}
              onOpen={() => setCalendarOpen(true)}
              onHover={pointCalendar}
              onFocusChange={pointCalendar}
            />
            <PictureSpot
              rect={SALON_BOOKS_SPOT}
              scene={salonScene}
              tagAt={SALON_BOOKS_TAG}
              label={pl.book.spotLabel(cardsDue)}
              name={pl.book.spot}
              icon={<LineIcon name="book" size={17} />}
              badge={cardsDue > 0 ? String(cardsDue) : undefined}
              onOpen={() => setBookOpen(true)}
              onHover={pointBooks}
              onFocusChange={pointBooks}
            />
          </>
        }
      >
        {session ? (
          <StudyPanel session={session} onFinished={setSummary} />
        ) : (
          <SalonHome
            onStartStudy={() => setSetupOpen(true)}
            onOpenCalendar={() => setCalendarOpen(true)}
          />
        )}
      </SceneScreen>
      <StudySetupSheet open={setupOpen} onClose={() => setSetupOpen(false)} />
      <SessionSummarySheet result={summary} onClose={() => setSummary(null)} />
      <CalendarSheet open={calendarOpen} onClose={() => setCalendarOpen(false)} />
      <BookDialog open={bookOpen} onClose={() => setBookOpen(false)} />
    </>
  );
}
