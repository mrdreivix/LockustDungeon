import { useMemo, useState } from 'react';
import {
  ALL_ROOMS,
  exploredOn,
  FLOOR_COUNT,
  floorStatus,
  landOf,
  LANDS,
  levelXp,
  roomCount,
} from '../../domain/dungeon';
import { pl } from '../../i18n/pl';
import type { Focus } from '../../render/core/fit';
import { dungeonMapScene, floorSpot, type DungeonMapProps } from '../../render/scenes/dungeonMap';
import { Button } from '../../ui/Button';
import { StarIcon } from '../../ui/icons/GameIcons';
import { LineIcon } from '../../ui/icons/LineIcon';
import { SceneScreen } from '../../ui/SceneScreen';
import typography from '../../ui/typography.module.css';
import { usePufek } from '../creature/usePufek';
import type { ScreenId } from '../navigation/screens';
import panel from '../rooms/RoomPanel.module.css';
import { PanelAction, PictureSpot } from '../rooms/RoomSpots';
import { FloorIcon, MapIcon } from './DungeonIcons';
import styles from './DungeonScreen.module.css';
import { FloorSheet } from './FloorSheet';
import { LandsSheet } from './LandsSheet';
import { mapFloors, useDungeon } from './useDungeon';

/** The door at the top stays in view; the stone floor under the map gives way first. */
const FOCUS: Focus = { x: 0.5, y: 0.35 };
const LAND_NAMES = LANDS.map((land) => pl.dungeon.lands[land.id].name);

type OpenSheet = { readonly kind: 'floor'; readonly floor: number } | { readonly kind: 'lands' };

/**
 * The dungeons, down the stairs from the cellar: a map of the lands and floors. The floor
 * Pufek is on opens its plan, where keys explore rooms one by one.
 */
export function DungeonScreen({ onNavigate }: { readonly onNavigate: (screen: ScreenId) => void }) {
  const view = useDungeon();
  const { progress } = view;
  const [sheet, setSheet] = useState<OpenSheet | null>(null);
  const [pointed, setPointed] = useState<number | null>(null);
  const [focused, setFocused] = useState<number | null>(null);
  const current = progress.deepest;
  const land = pl.dungeon.lands[landOf(current).id];
  const pufek = usePufek();
  const sceneProps = useMemo<DungeonMapProps>(
    () => ({
      creature: pufek,
      floors: mapFloors(progress),
      current,
      landNames: LAND_NAMES,
      highlight: pointed ?? focused,
    }),
    [pufek, progress, current, pointed, focused],
  );
  const openFloor = (floor: number) => setSheet({ kind: 'floor', floor });
  // every floor Pufek can go to is a tappable mark on the map
  const openFloors = Array.from({ length: FLOOR_COUNT }, (_, i) => i + 1).filter(
    (floor) => floorStatus(progress, floor) !== 'locked',
  );

  return (
    <>
      <SceneScreen
        scene={dungeonMapScene}
        sceneProps={sceneProps}
        label={`${pl.dungeon.sceneLabel(current, land.name)} ${land.description}`}
        focus={FOCUS}
        overlay={openFloors.map((floor) => (
          <PictureSpot
            key={floor}
            bare
            rect={floorSpot(floor)}
            scene={dungeonMapScene}
            label={pl.dungeon.floorSpot(floor)}
            onOpen={() => openFloor(floor)}
            onHover={(pointedAt) => setPointed(pointedAt ? floor : null)}
            onFocusChange={(isFocused) => setFocused(isFocused ? floor : null)}
          />
        ))}
      >
        <div className={panel.panel}>
          <div>
            <p className={typography.eyebrow}>{pl.dungeon.eyebrow(land.name)}</p>
            <h1 className={typography.heading}>
              {progress.rooms === ALL_ROOMS ? pl.dungeon.doneHeading : pl.dungeon.heading(current)}
            </h1>
          </div>
          <p className={panel.info}>
            <StarIcon size={22} />
            {pl.dungeon.levelInfo(progress.level, levelXp(progress.level + 1) - progress.xp)}
          </p>
          <div className={panel.actions}>
            <PanelAction
              icon={<FloorIcon size={40} />}
              name={pl.dungeon.planAction}
              hint={pl.dungeon.floorHint(exploredOn(progress, current), roomCount(current) - 1)}
              onOpen={() => openFloor(current)}
            />
            <PanelAction
              icon={<MapIcon size={40} />}
              name={pl.dungeon.landsAction}
              hint={pl.dungeon.landsHint}
              onOpen={() => setSheet({ kind: 'lands' })}
            />
          </div>
          <Button variant="secondary" onClick={() => onNavigate('cellar')}>
            <LineIcon name="cellar" size={20} />
            {pl.dungeon.back}
          </Button>
        </div>
      </SceneScreen>
      <FloorSheet
        open={sheet?.kind === 'floor'}
        floor={sheet?.kind === 'floor' ? sheet.floor : current}
        view={view}
        onFloor={openFloor}
        onClose={() => setSheet(null)}
      />
      <LandsSheet
        open={sheet?.kind === 'lands'}
        view={view}
        onFloor={openFloor}
        onClose={() => setSheet(null)}
      />
      {/* coming down the stairs: the purple light of the passage fades away */}
      <div className={styles.descend} aria-hidden="true" />
    </>
  );
}
