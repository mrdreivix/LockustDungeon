import { useMemo, useState } from 'react';
import keeperFaceUrl from '../../assets/guardians/keeper-face.webp';
import { dungeonProgress, isDungeonOpen } from '../../domain/dungeon';
import { keyCounts, totalKeys } from '../../domain/keys';
import { pl } from '../../i18n/pl';
import type { Focus } from '../../render/core/fit';
import { sceneTimeAt } from '../../render/core/sceneClock';
import {
  CELLAR_DOOR,
  CELLAR_DOOR_TAG,
  CELLAR_KEEPER,
  CELLAR_KEEPER_TAG,
  CELLAR_KEYRING,
  CELLAR_KEYRING_TAG,
  cellarScene,
  type CellarSceneProps,
} from '../../render/scenes/cellar';
import { useGameActions, useGameState } from '../../state/react/gameContext';
import { KeyIcon } from '../../ui/icons/GameIcons';
import { SceneScreen } from '../../ui/SceneScreen';
import { useToast } from '../../ui/toast/toastContext';
import { usePufek } from '../creature/usePufek';
import { DoorIcon } from '../dungeon/DungeonIcons';
import type { ScreenId } from '../navigation/screens';
import { PlannedFeatures, RoomPanel } from '../rooms/RoomPanel';
import { PanelAction, PictureSpot } from '../rooms/RoomSpots';
import { KeeperFight } from './KeeperFight';
import { KeeperPrompt } from './KeeperPrompt';
import styles from './CellarScreen.module.css';
import { KeyringIcon } from './KeyringIcon';
import { KeyringSheet } from './KeyringSheet';

const FOCUS: Focus = { x: 0.5, y: 0.8 };
/** How long after his fight's window closes the chains begin to drop (s). */
const FREED_DELAY_S = 0.35;

/** What in the picture can be pointed at: the way down, the key ring on the wall, Klucznik. */
type CellarSpot = 'door' | 'keyring' | 'keeper';

/** Klucznik's face, the icon of what leads to his fight. */
function KeeperFace({ size }: { readonly size: number }) {
  return <img className={styles.face} src={keeperFaceUrl} alt="" width={size} height={size} />;
}

/**
 * The cellar: the way down to the dungeons, and the key ring with all of Pufek's keys. Until
 * Pufek beats Klucznik, the troll stands in front of the door, chains bar the whole cellar and
 * Pufek is not there yet: the troll, the key ring and the panel's buttons all lead to his fight.
 */
export function CellarScreen({ onNavigate }: { readonly onNavigate: (screen: ScreenId) => void }) {
  const wallet = useGameState((state) => state.wallet);
  const counts = useMemo(() => keyCounts(wallet), [wallet]);
  const dungeon = useGameState((state) => state.dungeon);
  const floor = useMemo(() => dungeonProgress(dungeon).deepest, [dungeon]);
  const open = isDungeonOpen(dungeon);
  const actions = useGameActions();
  const showToast = useToast();
  const [pointed, setPointed] = useState<CellarSpot | null>(null);
  const [focused, setFocused] = useState<CellarSpot | null>(null);
  const [keysOpen, setKeysOpen] = useState(false);
  /** Tapping Klucznik asks first; only "Walcz!" opens his fight. */
  const [promptOpen, setPromptOpen] = useState(false);
  const [fightOpen, setFightOpen] = useState(false);
  /** When the chains fell (scene time), for the moment they drop. */
  const [freedAt, setFreedAt] = useState<number | null>(null);
  const pufek = usePufek();
  const sceneProps = useMemo<CellarSceneProps>(
    () => ({
      creature: pufek,
      highlight: pointed === 'door' || focused === 'door',
      keyringHighlight: pointed === 'keyring' || focused === 'keyring',
      keeper: !open,
      keeperHighlight: pointed === 'keeper' || focused === 'keeper',
      freedAt,
    }),
    [pufek, pointed, focused, open, freedAt],
  );
  const goDown = () => onNavigate('dungeon');
  const openKeys = () => setKeysOpen(true);
  const askToFight = () => setPromptOpen(true);
  const startFight = () => {
    setPromptOpen(false);
    setFightOpen(true);
  };
  const keysLocked = () => showToast(pl.keeper.keysLocked);
  const fightDone = (won: boolean) => {
    setFightOpen(false);
    if (!won) return;
    actions.beatKeeper();
    // the chains drop a moment after the window is gone, in front of the player's eyes
    setFreedAt(sceneTimeAt(performance.now()) + FREED_DELAY_S);
    showToast(pl.keeper.freed);
  };
  const pointAt = (spot: CellarSpot) => (on: boolean) =>
    setPointed((current) => (on ? spot : current === spot ? null : current));
  const focusOn = (spot: CellarSpot) => (on: boolean) =>
    setFocused((current) => (on ? spot : current === spot ? null : current));

  return (
    <>
      <SceneScreen
        scene={cellarScene}
        sceneProps={sceneProps}
        label={open ? pl.roomScreens.cellar.sceneLabel : pl.keeper.sceneLabel}
        focus={FOCUS}
        overlay={
          <>
            {open ? (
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
            ) : (
              <PictureSpot
                rect={CELLAR_KEEPER}
                tagAt={CELLAR_KEEPER_TAG}
                scene={cellarScene}
                label={pl.keeper.spot}
                name={pl.keeper.name}
                icon={<KeeperFace size={22} />}
                onOpen={askToFight}
                onHover={pointAt('keeper')}
                onFocusChange={focusOn('keeper')}
              />
            )}
            {/* the chained cellar's key ring can't be opened: no button on it then */}
            {open && (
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
            )}
          </>
        }
      >
        <RoomPanel
          room="cellar"
          heading={open ? undefined : pl.keeper.heading}
          lead={open ? undefined : pl.keeper.lead}
          info={
            <>
              <KeyIcon size={22} />
              {open ? pl.roomInfo.cellar(wallet.keys) : pl.keeper.info(wallet.keys)}
            </>
          }
        >
          {open ? (
            <PanelAction
              icon={<DoorIcon size={40} />}
              name={pl.dungeon.goDown}
              hint={pl.dungeon.goDownHint(floor, wallet.keys)}
              onOpen={goDown}
            />
          ) : (
            <PanelAction
              icon={<KeeperFace size={40} />}
              name={pl.keeper.fight}
              hint={pl.keeper.fightHint}
              onOpen={askToFight}
            />
          )}
          <PanelAction
            icon={<KeyringIcon size={40} />}
            name={pl.keyring.title}
            hint={open ? pl.keyring.hint(totalKeys(counts)) : pl.keeper.keysHint(totalKeys(counts))}
            onOpen={open ? openKeys : keysLocked}
            locked={!open}
          />
          <PlannedFeatures features={pl.roomScreens.cellar.features} />
        </RoomPanel>
      </SceneScreen>
      <KeyringSheet open={keysOpen} counts={counts} onClose={() => setKeysOpen(false)} />
      <KeeperPrompt open={promptOpen} onFight={startFight} onClose={() => setPromptOpen(false)} />
      <KeeperFight open={fightOpen} onDone={fightDone} />
    </>
  );
}
