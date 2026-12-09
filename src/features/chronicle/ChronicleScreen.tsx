import { useMemo, useState, type ReactNode } from 'react';
import { ACHIEVEMENTS, chronicleOf } from '../../domain/achievements';
import { pl } from '../../i18n/pl';
import type { Focus } from '../../render/core/fit';
import { CHRONICLE_SPOTS, chronicleScene, type ChronicleSpot } from '../../render/scenes/chronicle';
import { useGameState } from '../../state/react/gameContext';
import { LineIcon } from '../../ui/icons/LineIcon';
import { SceneScreen } from '../../ui/SceneScreen';
import { usePufek } from '../creature/usePufek';
import { LevelBadge } from '../level/LevelBadge';
import { LevelSheet } from '../level/LevelSheet';
import { levelFraction, useLevel } from '../level/useLevel';
import { RoomPanel } from '../rooms/RoomPanel';
import { PanelAction, PictureSpot } from '../rooms/RoomSpots';
import { chronicleSceneProps } from '../rooms/roomViews';
import { AchievementsSheet } from './AchievementsSheet';
import { BookIcon } from './BookIcon';
import { ChronicleBookSheet } from './ChronicleBookSheet';
import { MedalIcon } from './MedalIcon';

const FOCUS: Focus = { x: 0.5, y: 0.8 };

interface SpotCopy {
  readonly spot: ChronicleSpot;
  /** What the spot in the picture opens, for screen readers. */
  readonly label: string;
  readonly name: string;
  readonly hint: string;
  readonly icon: (size: number) => ReactNode;
}

/**
 * The Chronicle: the medal board opens the achievements, the big book on the lectern the
 * history of every session — both read from the study history — and the panel also opens the
 * player's level.
 */
export function ChronicleScreen() {
  const history = useGameState((state) => state.history);
  const totalStudyMs = useGameState((state) => state.totalStudyMs);
  const record = useMemo(() => chronicleOf(history), [history]);
  const [open, setOpen] = useState<ChronicleSpot | null>(null);
  const [levelOpen, setLevelOpen] = useState(false);
  const level = useLevel();
  const [hovered, setHovered] = useState<ChronicleSpot | null>(null);
  const [focused, setFocused] = useState<ChronicleSpot | null>(null);
  const highlight = hovered ?? focused;
  const pufek = usePufek();
  const sceneProps = useMemo(
    () => chronicleSceneProps(record, pufek, highlight),
    [record, pufek, highlight],
  );

  const spots: readonly SpotCopy[] = [
    {
      spot: 'medals',
      label: pl.achievements.open,
      name: pl.achievements.name,
      hint: pl.achievements.hint(record.earnedAt.size, ACHIEVEMENTS.length),
      icon: (size) => <MedalIcon group="time" earned size={size} />,
    },
    {
      spot: 'book',
      label: pl.chronicleBook.open,
      name: pl.chronicleBook.name,
      hint: pl.chronicleBook.hint,
      icon: (size) => <BookIcon size={size} />,
    },
  ];

  return (
    <>
      <SceneScreen
        scene={chronicleScene}
        sceneProps={sceneProps}
        label={pl.roomScreens.chronicle.sceneLabel}
        focus={FOCUS}
        overlay={spots.map((copy) => (
          <PictureSpot
            key={copy.spot}
            rect={CHRONICLE_SPOTS[copy.spot]}
            scene={chronicleScene}
            label={copy.label}
            name={copy.name}
            icon={copy.icon(22)}
            onOpen={() => setOpen(copy.spot)}
            onHover={(pointed) => setHovered(pointed ? copy.spot : null)}
            onFocusChange={(isFocused) => setFocused(isFocused ? copy.spot : null)}
          />
        ))}
      >
        <RoomPanel
          room="chronicle"
          info={
            <>
              <LineIcon name="chronicle" size={20} />
              {pl.roomInfo.chronicle(history.length, totalStudyMs)}
            </>
          }
        >
          {spots.map((copy) => (
            <PanelAction
              key={copy.spot}
              icon={copy.icon(40)}
              name={copy.name}
              hint={copy.hint}
              onOpen={() => setOpen(copy.spot)}
            />
          ))}
          <PanelAction
            icon={
              <LevelBadge
                level={level.level}
                progress={levelFraction(level)}
                look="medal"
                size={40}
              />
            }
            name={pl.level.name}
            hint={pl.level.hint(level.level, level.to - level.xp)}
            onOpen={() => setLevelOpen(true)}
          />
        </RoomPanel>
      </SceneScreen>
      <AchievementsSheet open={open === 'medals'} record={record} onClose={() => setOpen(null)} />
      <ChronicleBookSheet open={open === 'book'} record={record} onClose={() => setOpen(null)} />
      <LevelSheet open={levelOpen} level={level} onClose={() => setLevelOpen(false)} />
    </>
  );
}
