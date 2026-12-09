import { useMemo, useState, type ReactNode } from 'react';
import { CHEST_OPENS_AT, GEAR } from '../../domain/armory';
import { pl } from '../../i18n/pl';
import type { Focus } from '../../render/core/fit';
import {
  ARMORY_SPOTS,
  armoryScene,
  type ArmorySceneProps,
  type ArmorySpot,
} from '../../render/scenes/armory';
import { LineIcon } from '../../ui/icons/LineIcon';
import { SceneScreen } from '../../ui/SceneScreen';
import { usePufek } from '../creature/usePufek';
import { useDaylight } from '../daylight/useDaylight';
import { RoomPanel } from '../rooms/RoomPanel';
import { PanelAction, PictureSpot } from '../rooms/RoomSpots';
import { useChangeTime } from '../rooms/useChangeTime';
import { ChestIcon, RackIcon } from './ArmoryIcons';
import { ChestSheet } from './ChestSheet';
import { RackSheet } from './RackSheet';
import { useArmory } from './useArmory';

const FOCUS: Focus = { x: 0.5, y: 0.75 };

interface SpotCopy {
  readonly spot: ArmorySpot;
  /** What the spot in the picture opens, for screen readers. */
  readonly label: string;
  readonly name: string;
  readonly hint: string;
  readonly icon: (size: number) => ReactNode;
}

/**
 * The armory: the weapon rack hands Pufek his gear for the expeditions, the chest in the
 * corner is a stash that opens after some hours of study and grows with it.
 */
export function ArmoryScreen() {
  const view = useArmory();
  const daylight = useDaylight();
  const [open, setOpen] = useState<ArmorySpot | null>(null);
  const [hovered, setHovered] = useState<ArmorySpot | null>(null);
  const [focused, setFocused] = useState<ArmorySpot | null>(null);
  const highlight = hovered ?? focused;
  const changedAt = useChangeTime(JSON.stringify(view.pose));
  const { armory, totalStudyMs } = view;
  const chestLocked = armory.spaces === 0;
  const pufek = usePufek();
  const sceneProps = useMemo<ArmorySceneProps>(
    () => ({ creature: pufek, daylight, gear: view.pose, changedAt, highlight, chestLocked }),
    [pufek, daylight, view.pose, changedAt, highlight, chestLocked],
  );
  const carrying = pl.rack.carrying(view.carried.map(({ id }) => pl.rack.items[id]));

  const spots: readonly SpotCopy[] = [
    {
      spot: 'rack',
      label: pl.rack.open,
      name: pl.rack.name,
      hint: pl.rack.hint(armory.owned.length, GEAR.length),
      icon: (size) => <RackIcon size={size} />,
    },
    {
      spot: 'chest',
      label: pl.chest.open,
      name: pl.chest.name,
      hint: chestLocked
        ? pl.chest.hintLocked(CHEST_OPENS_AT - totalStudyMs)
        : pl.chest.hint(armory.stored.length, armory.spaces),
      icon: (size) => <ChestIcon size={size} locked={chestLocked} />,
    },
  ];

  return (
    <>
      <SceneScreen
        scene={armoryScene}
        sceneProps={sceneProps}
        label={[
          pl.roomScreens.armory.sceneLabel,
          carrying,
          chestLocked ? pl.chest.sceneLocked : '',
          pl.common.outside(daylight),
        ]
          .filter((part) => part !== '')
          .join(' ')}
        focus={FOCUS}
        overlay={spots.map((copy) => (
          <PictureSpot
            key={copy.spot}
            rect={ARMORY_SPOTS[copy.spot]}
            scene={armoryScene}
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
          room="armory"
          info={
            <>
              <LineIcon name="armory" size={20} />
              {`${pl.rack.powerLabel}: ${pl.rack.power(view.stats)}`}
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
        </RoomPanel>
      </SceneScreen>
      <RackSheet
        open={open === 'rack'}
        view={view}
        changedAt={changedAt}
        onClose={() => setOpen(null)}
      />
      <ChestSheet open={open === 'chest'} view={view} onClose={() => setOpen(null)} />
    </>
  );
}
