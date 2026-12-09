import { chronicleOf, type AchievementId } from '../domain/achievements';
import {
  armoryOf,
  armoryState,
  canEquip,
  canStore,
  equipGear,
  gearPlace,
  getGear,
  storeGear,
  takeOutGear,
  unequipSlot,
  type Armory,
  type GearId,
  type GearSlot,
} from '../domain/armory';
import { explore, type Exploration } from '../domain/dungeon';
import { renameEntry, type StudyEntry } from '../domain/history';
import { newlyUnlockedRooms, type RoomId } from '../domain/house';
import { playerLevel } from '../domain/level';
import {
  addPlan,
  removePlan,
  restorePlan,
  togglePlan,
  type PlanDraft,
  type PlanItem,
} from '../domain/planner';
import { MIN_SAVED_SESSION, NO_REWARDS, rewardsBetween, type Rewards } from '../domain/rewards';
import {
  addElapsed,
  finishSession,
  pauseSession,
  resumeSession,
  startSession,
} from '../domain/session';
import { currentStreak } from '../domain/streak';
import { addDays, atLocalTime, dayKeyOf, MINUTE, type Clock, type Millis } from '../domain/time';
import { deposit, spendKeys } from '../domain/wallet';
import {
  getCosmetic,
  ownsCosmetic,
  takeOffSlot,
  wearCosmetic,
  type CosmeticId,
  type OutfitSlot,
} from '../domain/wardrobe';
import { initialGameState, type GameState } from './gameState';
import { createStore, type Store } from './store';
import { unlocksIn } from './unlocks';

/** What happened when a session ended — shown in the summary sheet. */
export interface SessionResult {
  /** The saved history entry, or `null` when the session was too short to keep. */
  readonly entry: StudyEntry | null;
  readonly durationMs: Millis;
  readonly rewards: Rewards;
  readonly streakBefore: number;
  readonly streakAfter: number;
  /** Lifetime study total after this session. */
  readonly totalStudyMs: Millis;
  /** Rooms of the house that this session opened. */
  readonly unlockedRooms: readonly RoomId[];
  /** Achievements this session earned. */
  readonly newAchievements: readonly AchievementId[];
  /** The player's level before the session and after it, and the points the session brought. */
  readonly level: LevelChange;
}

export interface LevelChange {
  readonly before: number;
  readonly after: number;
  readonly xpGained: number;
}

export interface GameActions {
  startStudy(description: string): void;
  pauseStudy(): void;
  resumeStudy(): void;
  /** Ends the session, pays out rewards and saves it to the history. */
  finishStudy(): SessionResult | null;
  renameEntry(entryId: string, description: string): void;
  /** Puts on an item from the wardrobe (only one the player has). */
  wear(item: CosmeticId): void;
  /** Takes off whatever Pufek wears in the slot. */
  takeOff(slot: OutfitSlot): void;
  /** Pufek picks up a piece of gear from the rack or the chest (only one the player has). */
  equip(item: GearId): void;
  /** Pufek puts down what he carries in the slot, back on the rack. */
  unequip(slot: GearSlot): void;
  /** Puts a piece of gear into the chest, if it is open and has room. */
  store(item: GearId): void;
  /** Takes a piece of gear out of the chest, back on the rack. */
  takeOut(item: GearId): void;
  /**
   * Pufek explores a room of the dungeons for a key. `null` when there is no key or the room
   * cannot be explored now.
   */
  explore(floor: number, room: number): Exploration | null;
  /**
   * Writes a task or a meeting into the salon calendar. `null` when there is nothing to write
   * (an empty title) or the calendar is full.
   */
  addPlan(draft: PlanDraft): PlanItem | null;
  /** Ticks a task or a meeting off, or back on. */
  togglePlan(id: string): void;
  /** Crosses a task or a meeting out of the calendar; returns it, so it can be put back. */
  removePlan(id: string): PlanItem | null;
  /** Puts back what was crossed out a moment ago. */
  restorePlan(item: PlanItem): void;
  /** Shortcuts for development only — never shown to players. */
  readonly dev: DevActions;
}

export interface DevActions {
  addStudyTime(amount: Millis): void;
  /** Adds past study days so the fireplace and streak can be previewed. */
  simulateStreak(days: number): void;
  /** Keys for trying out the dungeons. */
  addKeys(count: number): void;
  reset(): void;
}

export interface Game {
  readonly store: Store<GameState>;
  readonly actions: GameActions;
  readonly clock: Clock;
}

export interface GameDependencies {
  readonly clock: Clock;
  readonly createId: () => string;
  readonly initialState?: GameState;
}

/**
 * The game's single entry point for changing state. UI code calls these actions;
 * the rules themselves live in `src/domain`.
 */
export function createGame({ clock, createId, initialState }: GameDependencies): Game {
  const store = createStore(initialState ?? initialGameState);
  const update = (change: (state: GameState) => GameState) => store.setState(change);
  /** Changes the armory as the player sees it (gear they have, a chest of its real size). */
  const updateArmory = (change: (armory: Armory) => GameState['armory'] | null) =>
    update((state) => {
      const changed = change(armoryOf(state.armory, unlocksIn(state), state.totalStudyMs));
      return changed ? { ...state, armory: changed } : state;
    });
  const updateSession = (
    change: (session: NonNullable<GameState['session']>) => GameState['session'],
  ) => update((state) => (state.session ? { ...state, session: change(state.session) } : state));

  const dev: DevActions = {
    addStudyTime(amount) {
      updateSession((session) => addElapsed(session, amount));
    },
    simulateStreak(days) {
      const today = dayKeyOf(clock.now());
      const durationMs = 25 * MINUTE;
      const entries: StudyEntry[] = Array.from({ length: days }, (_, index) => {
        const endedAt = atLocalTime(addDays(today, -(index + 1)), 18);
        return {
          id: createId(),
          description: 'Symulacja (dev)',
          startedAt: endedAt - durationMs,
          endedAt,
          durationMs,
        };
      });
      update((state) => ({
        ...state,
        history: [...state.history, ...entries].sort((a, b) => b.endedAt - a.endedAt),
      }));
    },
    addKeys(count) {
      update((state) => ({
        ...state,
        wallet: { ...state.wallet, keys: state.wallet.keys + count },
      }));
    },
    reset() {
      update(() => initialGameState);
    },
  };

  const actions: GameActions = {
    startStudy(description) {
      update((state) => {
        if (state.session) return state; // one session at a time
        return { ...state, session: startSession(createId(), description, clock.now()) };
      });
    },

    pauseStudy() {
      updateSession((session) => pauseSession(session, clock.now()));
    },

    resumeStudy() {
      updateSession((session) => resumeSession(session, clock.now()));
    },

    finishStudy() {
      const state = store.getState();
      if (!state.session) return null;

      const now = clock.now();
      const today = dayKeyOf(now);
      const finished = finishSession(state.session, now);
      const streakBefore = currentStreak(state.history, today);

      const levelBefore = playerLevel(state, today);

      if (finished.durationMs < MIN_SAVED_SESSION) {
        update((current) => ({ ...current, session: null }));
        return {
          entry: null,
          durationMs: finished.durationMs,
          rewards: NO_REWARDS,
          streakBefore,
          streakAfter: streakBefore,
          totalStudyMs: state.totalStudyMs,
          unlockedRooms: [],
          newAchievements: [],
          level: { before: levelBefore.level, after: levelBefore.level, xpGained: 0 },
        };
      }

      const totalStudyMs = state.totalStudyMs + finished.durationMs;
      const rewards = rewardsBetween(state.totalStudyMs, totalStudyMs);
      const history = [finished, ...state.history];
      const levelAfter = playerLevel({ ...state, history }, today);
      update(() => ({
        ...state,
        session: null,
        history,
        wallet: deposit(state.wallet, rewards),
        totalStudyMs,
      }));

      return {
        entry: finished,
        durationMs: finished.durationMs,
        rewards,
        streakBefore,
        streakAfter: currentStreak(history, today),
        totalStudyMs,
        unlockedRooms: newlyUnlockedRooms({ totalStudyMs: state.totalStudyMs }, { totalStudyMs }),
        newAchievements:
          chronicleOf(history).entries.find(({ entry }) => entry.id === finished.id)
            ?.achievements ?? [],
        level: {
          before: levelBefore.level,
          after: levelAfter.level,
          xpGained: levelAfter.xp - levelBefore.xp,
        },
      };
    },

    wear(id) {
      update((state) => {
        const item = getCosmetic(id);
        if (!ownsCosmetic(item, unlocksIn(state)) || state.outfit[item.slot] === id) return state;
        return { ...state, outfit: wearCosmetic(state.outfit, item) };
      });
    },

    takeOff(slot) {
      update((state) =>
        state.outfit[slot] === undefined
          ? state
          : { ...state, outfit: takeOffSlot(state.outfit, slot) },
      );
    },

    equip(id) {
      updateArmory((armory) =>
        canEquip(armory, id) ? equipGear(armoryState(armory), getGear(id)) : null,
      );
    },

    unequip(slot) {
      updateArmory((armory) =>
        armory.equipped[slot] ? unequipSlot(armoryState(armory), slot) : null,
      );
    },

    store(id) {
      updateArmory((armory) =>
        canStore(armory, id) ? storeGear(armoryState(armory), getGear(id)) : null,
      );
    },

    takeOut(id) {
      updateArmory((armory) =>
        gearPlace(armory, id) === 'chest' ? takeOutGear(armoryState(armory), id) : null,
      );
    },

    explore(floor, room) {
      const state = store.getState();
      if (state.wallet.keys < 1) return null;
      const explored = explore(state.dungeon, floor, room, clock.now());
      if (!explored) return null;
      update((current) => ({
        ...current,
        dungeon: explored.state,
        wallet: spendKeys(current.wallet, 1),
      }));
      return explored.result;
    },

    addPlan(draft) {
      const added = addPlan(store.getState().planner, draft, createId(), clock.now());
      if (!added) return null;
      update((state) => ({ ...state, planner: added.planner }));
      return added.item;
    },

    togglePlan(id) {
      update((state) => {
        const planner = togglePlan(state.planner, id);
        return planner === state.planner ? state : { ...state, planner };
      });
    },

    removePlan(id) {
      const removed = removePlan(store.getState().planner, id);
      if (!removed) return null;
      update((state) => ({ ...state, planner: removed.planner }));
      return removed.item;
    },

    restorePlan(item) {
      update((state) => {
        const planner = restorePlan(state.planner, item);
        return planner === state.planner ? state : { ...state, planner };
      });
    },

    renameEntry(entryId, description) {
      update((state) => {
        const history = renameEntry(state.history, entryId, description);
        return history.every((entry, index) => entry === state.history[index])
          ? state
          : { ...state, history };
      });
    },

    dev,
  };

  return { store, actions, clock };
}
