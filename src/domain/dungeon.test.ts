import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { GEAR } from './armory';
import {
  ALL_ROOMS,
  canExploreRoom,
  dungeonProgress,
  EMPTY_DUNGEON,
  explore,
  exploredOn,
  FLOOR_COUNT,
  floorPlan,
  floorStatus,
  frontierOf,
  isGuardianFloor,
  LANDS,
  landOf,
  levelOf,
  levelXp,
  PLAN_COLUMNS,
  PLAN_ROWS,
  roomCount,
  roomXp,
  treasureOn,
  type DungeonState,
} from './dungeon';
import { COSMETICS } from './wardrobe';

const floors = Array.from({ length: FLOOR_COUNT }, (_, index) => index + 1);

/** Explores rooms one by one, always the first one that can be explored on the floor. */
function exploreFirst(state: DungeonState, floor: number, times = 1): DungeonState {
  let current = state;
  for (let i = 0; i < times; i++) {
    const [room] = frontierOf(dungeonProgress(current), floor);
    assert.ok(room, `nothing to explore on floor ${floor}`);
    current = explore(current, floor, room.index, i)!.state;
  }
  return current;
}

/** Explores every room of a floor (the stairs last), which opens the floor below. */
function clearFloor(state: DungeonState, floor: number): DungeonState {
  let current = state;
  for (;;) {
    const frontier = frontierOf(dungeonProgress(current), floor);
    if (frontier.length === 0) return current;
    const room = frontier.find((candidate) => candidate.kind !== 'stairs') ?? frontier[0]!;
    current = explore(current, floor, room.index, 0)!.state;
  }
}

describe('the dungeon lands', () => {
  it('lie one under another, five floors each, harder the deeper', () => {
    assert.equal(LANDS.length, 5);
    assert.equal(FLOOR_COUNT, 25);
    assert.deepEqual(
      LANDS.map((land) => [land.firstFloor, land.lastFloor, land.difficulty]),
      [
        [1, 5, 1],
        [6, 10, 2],
        [11, 15, 3],
        [16, 20, 4],
        [21, 25, 5],
      ],
    );
    assert.equal(landOf(7).id, 'crystals');
    assert.deepEqual(
      floors.filter(isGuardianFloor),
      [5, 10, 15, 20, 25],
    );
  });

  it('get roomier the deeper Pufek goes', () => {
    assert.equal(roomCount(1), 4);
    assert.equal(roomCount(4), 5);
    assert.equal(roomCount(25), 12);
    // a key for every room but the entrances: about 83 hours of study for everything
    assert.equal(ALL_ROOMS, 167);
  });
});

describe('floor plans', () => {
  it('join every room to the entrance by corridors on the grid', () => {
    for (const floor of floors) {
      const { rooms } = floorPlan(floor);
      assert.equal(rooms.length, roomCount(floor));
      assert.deepEqual([rooms[0]!.column, rooms[0]!.row, rooms[0]!.from], [2, 0, null]);
      const cells = new Set(rooms.map((room) => `${room.column},${room.row}`));
      assert.equal(cells.size, rooms.length, `rooms overlap on floor ${floor}`);
      for (const room of rooms.slice(1)) {
        assert.ok(room.column >= 0 && room.column < PLAN_COLUMNS);
        assert.ok(room.row >= 0 && room.row < PLAN_ROWS);
        const from = rooms[room.from!]!;
        assert.ok(room.from! < room.index);
        assert.equal(Math.abs(from.column - room.column) + Math.abs(from.row - room.row), 1);
      }
    }
  });

  it('lead down by stairs; the guardian sleeps in front of them; the hoard ends it all', () => {
    for (const floor of floors) {
      const { rooms } = floorPlan(floor);
      const kinds = rooms.map((room) => room.kind);
      const end = floor === FLOOR_COUNT ? 'hoard' : 'stairs';
      assert.equal(kinds.filter((kind) => kind === end).length, 1, `floor ${floor}`);
      assert.equal(kinds.filter((kind) => kind === 'entrance').length, 1);
      const guardians = rooms.filter((room) => room.kind === 'guardian');
      assert.equal(guardians.length, isGuardianFloor(floor) ? 1 : 0, `floor ${floor}`);
      for (const guardian of guardians) {
        const behind = rooms.filter((room) => room.from === guardian.index);
        assert.deepEqual(
          behind.map((room) => room.kind),
          [end],
        );
      }
    }
  });

  it('are the same every time', () => {
    assert.equal(floorPlan(7), floorPlan(7));
    assert.deepEqual(
      floorPlan(7).rooms.map((room) => [room.column, room.row]),
      floorPlan(7).rooms.map((room) => [room.column, room.row]),
    );
  });
});

describe('treasures', () => {
  it('lie on their floors: the clothes and gear marked as dungeon finds', () => {
    const placed = floors.flatMap((floor) => {
      const treasure = treasureOn(floor);
      return treasure ? [[floor, treasure.id]] : [];
    });
    assert.deepEqual(placed, [
      [3, 'sunglasses'],
      [5, 'knightSword'],
      [8, 'crystalShield'],
      [12, 'wizardHat'],
      [15, 'mageRobe'],
      [18, 'wings'],
      [22, 'dragonEye'],
      [25, 'crown'],
    ]);
    const finds = [...COSMETICS, ...GEAR].filter((item) => item.source.kind === 'dungeon');
    assert.equal(finds.length, placed.length);
  });

  it('wait in a treasure room (on the last floor, in the hoard)', () => {
    for (const floor of floors) {
      const treasureRooms = floorPlan(floor).rooms.filter((room) => room.kind === 'treasure');
      const expected = treasureOn(floor) && floor !== FLOOR_COUNT ? 1 : 0;
      assert.equal(treasureRooms.length, expected, `floor ${floor}`);
    }
  });
});

describe('exploring', () => {
  it('starts at the foot of the stairs on the first floor', () => {
    const progress = dungeonProgress(EMPTY_DUNGEON);
    assert.equal(progress.deepest, 1);
    assert.deepEqual([...progress.explored.get(1)!], [0]);
    assert.equal(progress.xp, 0);
    assert.equal(progress.level, 1);
    assert.equal(floorStatus(progress, 1), 'open');
    assert.equal(floorStatus(progress, 2), 'locked');
  });

  it('goes room by room, only next to explored rooms and never twice', () => {
    const progress = dungeonProgress(EMPTY_DUNGEON);
    const plan = floorPlan(1);
    for (const room of plan.rooms) {
      assert.equal(canExploreRoom(progress, 1, room.index), room.from === 0);
    }
    assert.equal(canExploreRoom(progress, 2, 1), false);
    const first = frontierOf(progress, 1)[0]!;
    const state = explore(EMPTY_DUNGEON, 1, first.index, 1000)!.state;
    assert.equal(explore(state, 1, first.index, 2000), null);
    assert.equal(exploredOn(dungeonProgress(state), 1), 1);
  });

  it('opens the floor below with the stairs', () => {
    const state = clearFloor(EMPTY_DUNGEON, 1);
    const progress = dungeonProgress(state);
    assert.equal(progress.deepest, 2);
    assert.equal(floorStatus(progress, 1), 'cleared');
    assert.equal(floorStatus(progress, 2), 'open');
    assert.equal(progress.rooms, 3);
    assert.equal(progress.xp, 3 * roomXp(1, 'chamber'));
  });

  it('tells what an exploration brought', () => {
    let state = clearFloor(clearFloor(EMPTY_DUNGEON, 1), 2);
    // on floor 3 the treasure room holds the sunglasses
    const treasureRoom = floorPlan(3).rooms.find((room) => room.kind === 'treasure')!;
    while (!canExploreRoom(dungeonProgress(state), 3, treasureRoom.index)) {
      const next = frontierOf(dungeonProgress(state), 3).find((room) => room.kind !== 'stairs');
      state = explore(state, 3, next!.index, 0)!.state;
    }
    const found = explore(state, 3, treasureRoom.index, 0)!;
    assert.deepEqual(found.result.treasure, { kind: 'cosmetic', id: 'sunglasses' });
    assert.equal(found.result.xp, roomXp(3, 'treasure'));
    assert.ok(dungeonProgress(found.state).treasures.has(3));
  });

  it('skips saved rooms that do not fit (the plans may change one day)', () => {
    const first = frontierOf(dungeonProgress(EMPTY_DUNGEON), 1)[0]!;
    const state: DungeonState = {
      explored: [
        { floor: 1, room: 0, at: 0 }, // the entrance is free
        { floor: 2, room: 1, at: 0 }, // floor 2 is not open
        { floor: 1, room: 99, at: 0 }, // no such room
        { floor: 1, room: first.index, at: 0 },
        { floor: 1, room: first.index, at: 0 }, // twice
      ],
    };
    const progress = dungeonProgress(state);
    assert.equal(progress.rooms, 1);
    assert.deepEqual(progress.last, { floor: 1, room: first.index, at: 0 });
  });

  it('goes all the way down to the dragon’s hoard', () => {
    let state = EMPTY_DUNGEON;
    for (const floor of floors) state = clearFloor(state, floor);
    const progress = dungeonProgress(state);
    assert.equal(progress.deepest, FLOOR_COUNT);
    assert.equal(progress.rooms, ALL_ROOMS);
    assert.ok(floors.every((floor) => floorStatus(progress, floor) === 'cleared'));
    assert.equal(progress.treasures.size, 8);
    assert.equal(progress.level, 20);
  });
});

describe('explorer levels', () => {
  it('need 50 experience more for every level', () => {
    assert.deepEqual(
      [1, 2, 3, 4, 5].map(levelXp),
      [0, 50, 150, 300, 500],
    );
    assert.equal(levelOf(0), 1);
    assert.equal(levelOf(49), 1);
    assert.equal(levelOf(50), 2);
    assert.equal(levelOf(299), 3);
    assert.equal(levelOf(300), 4);
  });

  it('come from rooms: deeper ones give more, a guardian three times as much', () => {
    assert.equal(roomXp(1, 'chamber'), 10);
    assert.equal(roomXp(2, 'stairs'), 13);
    assert.equal(roomXp(5, 'guardian'), 66);
    assert.equal(roomXp(25, 'hoard'), 410);
    assert.equal(roomXp(4, 'entrance'), 0);
  });

  it('rise as Pufek explores', () => {
    const state = exploreFirst(clearFloor(EMPTY_DUNGEON, 1), 2, 2);
    const progress = dungeonProgress(state);
    assert.equal(progress.xp, 30 + 2 * 13);
    assert.equal(progress.level, 2);
  });
});
