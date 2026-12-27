import { useState } from 'react';
import { config } from '../config';
import { isDungeonOpen } from '../domain/dungeon';
import { ArmoryScreen } from '../features/armory/ArmoryScreen';
import { CellarScreen } from '../features/cellar/CellarScreen';
import { ChronicleScreen } from '../features/chronicle/ChronicleScreen';
import { DevPanel } from '../features/dev/DevPanel';
import { DungeonScreen } from '../features/dungeon/DungeonScreen';
import { HouseScreen } from '../features/house/HouseScreen';
import { useRoomStatuses } from '../features/house/useRoomStatuses';
import { Hud } from '../features/hud/Hud';
import { KitchenScreen } from '../features/kitchen/KitchenScreen';
import { BottomNav } from '../features/navigation/BottomNav';
import type { ScreenId } from '../features/navigation/screens';
import { SalonScreen } from '../features/salon/SalonScreen';
import { ShopScreen } from '../features/shop/ShopScreen';
import { WardrobeScreen } from '../features/wardrobe/WardrobeScreen';
import { useGameState } from '../state/react/gameContext';
import { ToastProvider } from '../ui/toast/ToastProvider';
import styles from './App.module.css';

/** The app shell: top bar, the current screen and the room tabs. */
export function App() {
  const [screen, setScreen] = useState<ScreenId>('salon');
  const studying = useGameState((state) => state.session !== null);
  const statuses = useRoomStatuses();
  const dungeonOpen = useGameState((state) => isDungeonOpen(state.dungeon));
  // A session always happens at the desk in the salon, and the tabs hide to keep focus.
  // A room that is closed (e.g. after a reset) also falls back to the salon; the dungeons
  // are open as long as the cellar is, and once Klucznik in the cellar is beaten.
  const isOpen =
    screen === 'house' || statuses[screen === 'dungeon' ? 'cellar' : screen] === 'available';
  const current: ScreenId =
    studying || !isOpen ? 'salon' : screen === 'dungeon' && !dungeonOpen ? 'cellar' : screen;

  return (
    <ToastProvider>
      <div className={styles.app}>
        <Hud screen={current} onOpenHouse={() => setScreen('house')} />
        <main className={styles.main}>
          <CurrentScreen screen={current} onNavigate={setScreen} />
        </main>
        {!studying && <BottomNav current={current} onNavigate={setScreen} />}
        {config.devTools && <DevPanel />}
      </div>
    </ToastProvider>
  );
}

interface CurrentScreenProps {
  readonly screen: ScreenId;
  readonly onNavigate: (screen: ScreenId) => void;
}

function CurrentScreen({ screen, onNavigate }: CurrentScreenProps) {
  switch (screen) {
    case 'salon':
      return <SalonScreen />;
    case 'house':
      return <HouseScreen onNavigate={onNavigate} />;
    case 'chronicle':
      return <ChronicleScreen />;
    case 'kitchen':
      return <KitchenScreen />;
    case 'wardrobe':
      return <WardrobeScreen />;
    case 'cellar':
      return <CellarScreen onNavigate={onNavigate} />;
    case 'dungeon':
      return <DungeonScreen onNavigate={onNavigate} />;
    case 'armory':
      return <ArmoryScreen />;
    case 'shop':
      return <ShopScreen />;
  }
}
