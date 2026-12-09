import { useMemo, useState } from 'react';
import { pl } from '../../i18n/pl';
import type { Focus } from '../../render/core/fit';
import {
  SHOPKEEPER,
  SHOPKEEPER_TAG,
  shopScene,
  type ShopSceneProps,
} from '../../render/scenes/shop';
import { LineIcon } from '../../ui/icons/LineIcon';
import { SceneScreen } from '../../ui/SceneScreen';
import { useToast } from '../../ui/toast/toastContext';
import { usePufek } from '../creature/usePufek';
import { useDaylight } from '../daylight/useDaylight';
import { RoomPanel } from '../rooms/RoomPanel';
import { PictureSpot } from '../rooms/RoomSpots';
import { useChangeTime } from '../rooms/useChangeTime';

/** Higher than in the other rooms: the shopkeeper's face must clear the top bar on small phones. */
const FOCUS: Focus = { x: 0.5, y: 0.6 };

/**
 * The shop: the shopkeeper waits behind his counter. The shop itself does not open yet —
 * the shopkeeper only says hello (and nods), and the panel lists going in as coming soon.
 */
export function ShopScreen() {
  const daylight = useDaylight();
  const showToast = useToast();
  const [pointed, setPointed] = useState(false);
  const [focused, setFocused] = useState(false);
  const [greetings, setGreetings] = useState(0);
  const greetedAt = useChangeTime(String(greetings));
  const pufek = usePufek();
  const sceneProps = useMemo<ShopSceneProps>(
    () => ({ creature: pufek, daylight, highlight: pointed || focused, greetedAt }),
    [pufek, daylight, pointed, focused, greetedAt],
  );
  const greet = () => {
    setGreetings((count) => count + 1);
    showToast(pl.shop.greeting);
  };

  return (
    <SceneScreen
      scene={shopScene}
      sceneProps={sceneProps}
      label={`${pl.roomScreens.shop.sceneLabel} ${pl.common.outside(daylight)}`}
      focus={FOCUS}
      overlay={
        <PictureSpot
          rect={SHOPKEEPER}
          tagAt={SHOPKEEPER_TAG}
          scene={shopScene}
          label={pl.shop.keeperLabel}
          name={pl.shop.keeper}
          icon={<LineIcon name="shop" size={20} />}
          opensDialog={false}
          onOpen={greet}
          onHover={setPointed}
          onFocusChange={setFocused}
        />
      }
    >
      <RoomPanel room="shop" />
    </SceneScreen>
  );
}
