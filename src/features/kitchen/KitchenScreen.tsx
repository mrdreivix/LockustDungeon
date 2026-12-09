import { useMemo, useState } from 'react';
import { CRAFTING_STATIONS, EMPTY_PANTRY, type CraftingStation } from '../../domain/crafting';
import { pl } from '../../i18n/pl';
import type { Focus } from '../../render/core/fit';
import {
  KITCHEN_STATIONS,
  kitchenScene,
  type KitchenSceneProps,
} from '../../render/scenes/kitchen';
import { SceneScreen } from '../../ui/SceneScreen';
import { usePufek } from '../creature/usePufek';
import { useDaylight } from '../daylight/useDaylight';
import { RoomPanel } from '../rooms/RoomPanel';
import { PanelAction, PictureSpot } from '../rooms/RoomSpots';
import { CraftingSheet } from './CraftingSheet';
import { RecipeIcon, STATION_ICON } from './RecipeIcon';

const FOCUS: Focus = { x: 0.5, y: 0.72 };

/** The alchemist's kitchen: potions brew in the cauldron, food cooks on the stove. */
export function KitchenScreen() {
  const [open, setOpen] = useState<CraftingStation | null>(null);
  const [hovered, setHovered] = useState<CraftingStation | null>(null);
  const [focused, setFocused] = useState<CraftingStation | null>(null);
  const highlight = hovered ?? focused;
  const daylight = useDaylight();
  const pufek = usePufek();
  const sceneProps = useMemo<KitchenSceneProps>(
    () => ({ creature: pufek, daylight, highlight }),
    [pufek, daylight, highlight],
  );

  return (
    <>
      <SceneScreen
        scene={kitchenScene}
        sceneProps={sceneProps}
        label={`${pl.roomScreens.kitchen.sceneLabel} ${pl.common.outside(daylight)}`}
        focus={FOCUS}
        overlay={CRAFTING_STATIONS.map((station) => {
          const copy = pl.crafting.stations[station];
          return (
            <PictureSpot
              key={station}
              rect={KITCHEN_STATIONS[station]}
              scene={kitchenScene}
              label={copy.open}
              name={copy.name}
              icon={<RecipeIcon recipe={STATION_ICON[station]} size={20} />}
              onOpen={() => setOpen(station)}
              onHover={(pointed) => setHovered(pointed ? station : null)}
              onFocusChange={(isFocused) => setFocused(isFocused ? station : null)}
            />
          );
        })}
      >
        <RoomPanel room="kitchen">
          {CRAFTING_STATIONS.map((station) => {
            const copy = pl.crafting.stations[station];
            return (
              <PanelAction
                key={station}
                icon={<RecipeIcon recipe={STATION_ICON[station]} size={38} />}
                name={copy.name}
                hint={copy.hint}
                onOpen={() => setOpen(station)}
              />
            );
          })}
        </RoomPanel>
      </SceneScreen>
      {/* Ingredients start dropping with the dungeons; until then the pantry is empty. */}
      <CraftingSheet station={open} pantry={EMPTY_PANTRY} onClose={() => setOpen(null)} />
    </>
  );
}
