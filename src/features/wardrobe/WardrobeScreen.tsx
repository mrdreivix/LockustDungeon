import { useMemo, useState } from 'react';
import { COSMETICS, ownsCosmetic } from '../../domain/wardrobe';
import { pl } from '../../i18n/pl';
import type { Focus } from '../../render/core/fit';
import { CLOSET_RECT, wardrobeScene, type WardrobeSceneProps } from '../../render/scenes/wardrobe';
import { SceneScreen } from '../../ui/SceneScreen';
import { dressedPufek } from '../creature/pufek';
import { RoomPanel } from '../rooms/RoomPanel';
import { PanelAction, PictureSpot } from '../rooms/RoomSpots';
import { useChangeTime } from '../rooms/useChangeTime';
import { ClosetIcon } from './ClosetIcon';
import { ClosetSheet } from './ClosetSheet';
import { useOutfit } from './useOutfit';

const FOCUS: Focus = { x: 0.57, y: 0.8 };

/** The wardrobe: open it to choose what Pufek wears; he shows it off in front of the mirror. */
export function WardrobeScreen() {
  const view = useOutfit();
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const dressedAt = useChangeTime(JSON.stringify(view.pose));
  const sceneProps = useMemo<WardrobeSceneProps>(
    () => ({ creature: dressedPufek(view.pose), dressedAt, highlight: hovered || focused }),
    [view.pose, dressedAt, hovered, focused],
  );
  const owned = COSMETICS.filter((item) => ownsCosmetic(item, view.unlocks)).length;
  const wearing = pl.closet.wearing(view.worn.map(({ id }) => pl.closet.items[id]));

  return (
    <>
      <SceneScreen
        scene={wardrobeScene}
        sceneProps={sceneProps}
        label={`${pl.roomScreens.wardrobe.sceneLabel} ${wearing}`}
        focus={FOCUS}
        overlay={
          <PictureSpot
            rect={CLOSET_RECT}
            scene={wardrobeScene}
            label={pl.closet.open}
            name={pl.closet.name}
            icon={<ClosetIcon size={22} />}
            onOpen={() => setOpen(true)}
            onHover={setHovered}
            onFocusChange={setFocused}
          />
        }
      >
        <RoomPanel room="wardrobe" info={wearing}>
          <PanelAction
            icon={<ClosetIcon size={40} />}
            name={pl.closet.name}
            hint={pl.closet.hint(owned, COSMETICS.length)}
            onOpen={() => setOpen(true)}
          />
        </RoomPanel>
      </SceneScreen>
      <ClosetSheet
        open={open}
        view={view}
        dressedAt={dressedAt}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
