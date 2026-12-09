import { useMemo, useState } from 'react';
import { dungeonProgress } from '../../domain/dungeon';
import { pl } from '../../i18n/pl';
import type { Focus } from '../../render/core/fit';
import {
  CELLAR_DOOR,
  CELLAR_DOOR_TAG,
  cellarScene,
  type CellarSceneProps,
} from '../../render/scenes/cellar';
import { useGameState } from '../../state/react/gameContext';
import { KeyIcon } from '../../ui/icons/GameIcons';
import { SceneScreen } from '../../ui/SceneScreen';
import { usePufek } from '../creature/usePufek';
import { DoorIcon } from '../dungeon/DungeonIcons';
import type { ScreenId } from '../navigation/screens';
import { PlannedFeatures, RoomPanel } from '../rooms/RoomPanel';
import { PanelAction, PictureSpot } from '../rooms/RoomSpots';

const FOCUS: Focus = { x: 0.5, y: 0.8 };

/** The cellar: the treasure chest and the way down to the dungeons. */
export function CellarScreen({ onNavigate }: { readonly onNavigate: (screen: ScreenId) => void }) {
  const keys = useGameState((state) => state.wallet.keys);
  const dungeon = useGameState((state) => state.dungeon);
  const floor = useMemo(() => dungeonProgress(dungeon).deepest, [dungeon]);
  const [pointed, setPointed] = useState(false);
  const [focused, setFocused] = useState(false);
  const pufek = usePufek();
  const sceneProps = useMemo<CellarSceneProps>(
    () => ({ creature: pufek, highlight: pointed || focused }),
    [pufek, pointed, focused],
  );
  const goDown = () => onNavigate('dungeon');

  return (
    <SceneScreen
      scene={cellarScene}
      sceneProps={sceneProps}
      label={pl.roomScreens.cellar.sceneLabel}
      focus={FOCUS}
      overlay={
        <PictureSpot
          rect={CELLAR_DOOR}
          tagAt={CELLAR_DOOR_TAG}
          scene={cellarScene}
          label={pl.dungeon.door}
          name={pl.dungeon.doorName}
          icon={<DoorIcon size={22} />}
          opensDialog={false}
          onOpen={goDown}
          onHover={setPointed}
          onFocusChange={setFocused}
        />
      }
    >
      <RoomPanel
        room="cellar"
        info={
          <>
            <KeyIcon size={22} />
            {pl.roomInfo.cellar(keys)}
          </>
        }
      >
        <PanelAction
          icon={<DoorIcon size={40} />}
          name={pl.dungeon.goDown}
          hint={pl.dungeon.goDownHint(floor, keys)}
          onOpen={goDown}
        />
        <PlannedFeatures features={pl.roomScreens.cellar.features} />
      </RoomPanel>
    </SceneScreen>
  );
}
