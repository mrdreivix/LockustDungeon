import { useMemo, useState } from 'react';
import { dungeonProgress } from '../../domain/dungeon';
import { keyCounts, totalKeys } from '../../domain/keys';
import { pl } from '../../i18n/pl';
import type { Focus } from '../../render/core/fit';
import {
  CELLAR_DOOR,
  CELLAR_DOOR_TAG,
  CELLAR_KEYRING,
  CELLAR_KEYRING_TAG,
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
import { KeyringIcon } from './KeyringIcon';
import { KeyringSheet } from './KeyringSheet';

const FOCUS: Focus = { x: 0.5, y: 0.8 };

/** What in the picture can be pointed at: the way down, or the key ring on the wall. */
type CellarSpot = 'door' | 'keyring';

/** The cellar: the way down to the dungeons, and the key ring with all of Pufek's keys. */
export function CellarScreen({ onNavigate }: { readonly onNavigate: (screen: ScreenId) => void }) {
  const wallet = useGameState((state) => state.wallet);
  const counts = useMemo(() => keyCounts(wallet), [wallet]);
  const dungeon = useGameState((state) => state.dungeon);
  const floor = useMemo(() => dungeonProgress(dungeon).deepest, [dungeon]);
  const [pointed, setPointed] = useState<CellarSpot | null>(null);
  const [focused, setFocused] = useState<CellarSpot | null>(null);
  const [keysOpen, setKeysOpen] = useState(false);
  const pufek = usePufek();
  const sceneProps = useMemo<CellarSceneProps>(
    () => ({
      creature: pufek,
      highlight: pointed === 'door' || focused === 'door',
      keyringHighlight: pointed === 'keyring' || focused === 'keyring',
    }),
    [pufek, pointed, focused],
  );
  const goDown = () => onNavigate('dungeon');
  const openKeys = () => setKeysOpen(true);
  const pointAt = (spot: CellarSpot) => (on: boolean) =>
    setPointed((current) => (on ? spot : current === spot ? null : current));
  const focusOn = (spot: CellarSpot) => (on: boolean) =>
    setFocused((current) => (on ? spot : current === spot ? null : current));

  return (
    <>
      <SceneScreen
        scene={cellarScene}
        sceneProps={sceneProps}
        label={pl.roomScreens.cellar.sceneLabel}
        focus={FOCUS}
        overlay={
          <>
            <PictureSpot
              rect={CELLAR_DOOR}
              tagAt={CELLAR_DOOR_TAG}
              scene={cellarScene}
              label={pl.dungeon.door}
              name={pl.dungeon.doorName}
              icon={<DoorIcon size={22} />}
              opensDialog={false}
              onOpen={goDown}
              onHover={pointAt('door')}
              onFocusChange={focusOn('door')}
            />
            <PictureSpot
              rect={CELLAR_KEYRING}
              tagAt={CELLAR_KEYRING_TAG}
              scene={cellarScene}
              label={pl.keyring.open}
              name={pl.keyring.name}
              icon={<KeyringIcon size={22} />}
              onOpen={openKeys}
              onHover={pointAt('keyring')}
              onFocusChange={focusOn('keyring')}
            />
          </>
        }
      >
        <RoomPanel
          room="cellar"
          info={
            <>
              <KeyIcon size={22} />
              {pl.roomInfo.cellar(wallet.keys)}
            </>
          }
        >
          <PanelAction
            icon={<DoorIcon size={40} />}
            name={pl.dungeon.goDown}
            hint={pl.dungeon.goDownHint(floor, wallet.keys)}
            onOpen={goDown}
          />
          <PanelAction
            icon={<KeyringIcon size={40} />}
            name={pl.keyring.title}
            hint={pl.keyring.hint(totalKeys(counts))}
            onOpen={openKeys}
          />
          <PlannedFeatures features={pl.roomScreens.cellar.features} />
        </RoomPanel>
      </SceneScreen>
      <KeyringSheet open={keysOpen} counts={counts} onClose={() => setKeysOpen(false)} />
    </>
  );
}
