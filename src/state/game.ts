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
import type { Book } from '../domain/book';
import { beatKeeper, explore, isDungeonOpen, type Exploration } from '../domain/dungeon';
import {
  addCard,
  addDeck,
  editCard,
  removeCard,
  removeDeck,
  renameDeck,
  restoreCard,
  restoreDeck,
  reviewCard,
  type Card,
  type CardDraft,
  type Deck,
  type Recall,
  type RemovedCard,
  type RemovedDeck,
} from '../domain/flashcards';
import { renameEntry, type StudyEntry } from '../domain/history';
import { newlyUnlockedRooms, type RoomId } from '../domain/house';
import { playerLevel } from '../domain/level';
import {
  addNote,
  editNote,
  removeNote,
  restoreNote,
  toggleNotePin,
  type Note,
  type NoteDraft,
  type RemovedNote,
} from '../domain/notes';
import {
  addPlan,
  editPlan,
  removePlan,
  restorePlan,
  togglePlan,
  type PlanDraft,
  type PlanItem,
} from '../domain/planner';
import {
  addProject,
  addTopics,
  editProject,
  removeProject,
  removeTopic,
  renameTopic,
  restoreProject,
  restoreTopic,
  toggleTopic,
  type Project,
  type ProjectDraft,
  type RemovedProject,
  type RemovedTopic,
  type Topic,
} from '../domain/projects';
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
import { addKeys, type KeyRarity } from '../domain/keys';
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
  /** Klucznik is beaten: the chains fall off the dungeons' door and the key ring. */
  beatKeeper(): void;
  /**
   * Writes a task or a date to remember into the salon calendar (and so the alchemist's book).
   * `null` when there is nothing to write (an empty title) or the calendar is full.
   */
  addPlan(draft: PlanDraft): PlanItem | null;
  /** Rewrites a plan; `false` when the draft has nothing to write. */
  editPlan(id: string, draft: PlanDraft): boolean;
  /** Ticks a plan off, or back on. */
  togglePlan(id: string): void;
  /** Crosses a plan out of the calendar; returns it, so it can be put back. */
  removePlan(id: string): PlanItem | null;
  /** Puts back what was crossed out a moment ago. */
  restorePlan(item: PlanItem): void;
  /** The flashcards, notes and study projects of the alchemist's book. */
  readonly book: BookActions;
  /** Shortcuts for development only — never shown to players. */
  readonly dev: DevActions;
}

/**
 * Writing in the alchemist's book. Adding returns what was written (`null` when there is
 * nothing to write or no room); editing returns `false` for the same reasons; removing returns
 * what was taken out, so an undo can put it back.
 */
export interface BookActions {
  addDeck(name: string): Deck | null;
  renameDeck(id: string, name: string): boolean;
  removeDeck(id: string): RemovedDeck | null;
  restoreDeck(removed: RemovedDeck): void;
  addCard(deckId: string, draft: CardDraft): Card | null;
  editCard(id: string, draft: CardDraft): boolean;
  removeCard(id: string): RemovedCard | null;
  restoreCard(removed: RemovedCard): void;
  /** The player answered a card during a review. */
  reviewCard(id: string, recall: Recall): void;

  addNote(draft: NoteDraft): Note | null;
  editNote(id: string, draft: NoteDraft): boolean;
  toggleNotePin(id: string): void;
  removeNote(id: string): RemovedNote | null;
  restoreNote(removed: RemovedNote): void;

  /** A project with its first topics (one per line of the list). */
  addProject(draft: ProjectDraft, topics: readonly string[]): Project | null;
  editProject(id: string, draft: ProjectDraft): boolean;
  removeProject(id: string): RemovedProject | null;
  restoreProject(removed: RemovedProject): void;
  addTopics(projectId: string, titles: readonly string[]): readonly Topic[] | null;
  renameTopic(projectId: string, topicId: string, title: string): boolean;
  /** Marks a topic as learned, or not learned after all. */
  toggleTopic(projectId: string, topicId: string): void;
  removeTopic(projectId: string, topicId: string): RemovedTopic | null;
  restoreTopic(removed: RemovedTopic): void;
}

export interface DevActions {
  addStudyTime(amount: Millis): void;
  /** Adds past study days so the fireplace and streak can be previewed. */
  simulateStreak(days: number): void;
  /** Keys for trying out the dungeons (common ones), or the key ring (the rarer kinds). */
  addKeys(count: number, rarity?: KeyRarity): void;
  /** Puts Klucznik and his chains back in the cellar, to fight him again. */
  restoreKeeper(): void;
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
  /** Changes one part of the book; `null` from `change` leaves the state as it was. */
  const updateBook = <K extends keyof Book>(key: K, change: (part: Book[K]) => Book[K] | null) => {
    let changed = false;
    update((state) => {
      const part = change(state.book[key]);
      if (part === null || part === state.book[key]) return state;
      changed = true;
      return { ...state, book: { ...state.book, [key]: part } };
    });
    return changed;
  };
  const today = () => dayKeyOf(clock.now());

  const book: BookActions = {
    addDeck(name) {
      const added = addDeck(store.getState().book.flashcards, name, createId(), clock.now());
      if (!added) return null;
      updateBook('flashcards', () => added.flashcards);
      return added.deck;
    },
    renameDeck(id, name) {
      return updateBook('flashcards', (flashcards) => renameDeck(flashcards, id, name));
    },
    removeDeck(id) {
      const removed = removeDeck(store.getState().book.flashcards, id);
      if (!removed) return null;
      updateBook('flashcards', () => removed.flashcards);
      return removed.removed;
    },
    restoreDeck(removed) {
      updateBook('flashcards', (flashcards) => restoreDeck(flashcards, removed));
    },
    addCard(deckId, draft) {
      const added = addCard(
        store.getState().book.flashcards,
        deckId,
        draft,
        createId(),
        clock.now(),
        today(),
      );
      if (!added) return null;
      updateBook('flashcards', () => added.flashcards);
      return added.card;
    },
    editCard(id, draft) {
      return updateBook('flashcards', (flashcards) => editCard(flashcards, id, draft));
    },
    removeCard(id) {
      const removed = removeCard(store.getState().book.flashcards, id);
      if (!removed) return null;
      updateBook('flashcards', () => removed.flashcards);
      return removed.removed;
    },
    restoreCard(removed) {
      updateBook('flashcards', (flashcards) => restoreCard(flashcards, removed));
    },
    reviewCard(id, recall) {
      updateBook('flashcards', (flashcards) => reviewCard(flashcards, id, recall, today()));
    },

    addNote(draft) {
      const added = addNote(store.getState().book.notes, draft, createId(), clock.now());
      if (!added) return null;
      updateBook('notes', () => added.notes);
      return added.note;
    },
    editNote(id, draft) {
      return updateBook('notes', (notes) => editNote(notes, id, draft, clock.now()));
    },
    toggleNotePin(id) {
      updateBook('notes', (notes) => toggleNotePin(notes, id, clock.now()));
    },
    removeNote(id) {
      const removed = removeNote(store.getState().book.notes, id);
      if (!removed) return null;
      updateBook('notes', () => removed.notes);
      return removed.removed;
    },
    restoreNote(removed) {
      updateBook('notes', (notes) => restoreNote(notes, removed));
    },

    addProject(draft, topics) {
      const added = addProject(
        store.getState().book.projects,
        draft,
        topics,
        createId,
        clock.now(),
      );
      if (!added) return null;
      updateBook('projects', () => added.projects);
      return added.project;
    },
    editProject(id, draft) {
      return updateBook('projects', (projects) => editProject(projects, id, draft));
    },
    removeProject(id) {
      const removed = removeProject(store.getState().book.projects, id);
      if (!removed) return null;
      updateBook('projects', () => removed.projects);
      return removed.removed;
    },
    restoreProject(removed) {
      updateBook('projects', (projects) => restoreProject(projects, removed));
    },
    addTopics(projectId, titles) {
      const added = addTopics(store.getState().book.projects, projectId, titles, createId);
      if (!added) return null;
      updateBook('projects', () => added.projects);
      return added.topics;
    },
    renameTopic(projectId, topicId, title) {
      return updateBook('projects', (projects) => renameTopic(projects, projectId, topicId, title));
    },
    toggleTopic(projectId, topicId) {
      updateBook('projects', (projects) => toggleTopic(projects, projectId, topicId));
    },
    removeTopic(projectId, topicId) {
      const removed = removeTopic(store.getState().book.projects, projectId, topicId);
      if (!removed) return null;
      updateBook('projects', () => removed.projects);
      return removed.removed;
    },
    restoreTopic(removed) {
      updateBook('projects', (projects) => restoreTopic(projects, removed));
    },
  };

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
    addKeys(count, rarity = 'common') {
      update((state) => ({ ...state, wallet: addKeys(state.wallet, rarity, count) }));
    },
    restoreKeeper() {
      update((state) =>
        state.dungeon.keeperBeaten
          ? { ...state, dungeon: { ...state.dungeon, keeperBeaten: false } }
          : state,
      );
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
      if (!isDungeonOpen(state.dungeon) || state.wallet.keys < 1) return null;
      const explored = explore(state.dungeon, floor, room, clock.now());
      if (!explored) return null;
      update((current) => ({
        ...current,
        dungeon: explored.state,
        wallet: spendKeys(current.wallet, 1),
      }));
      return explored.result;
    },

    beatKeeper() {
      update((state) => {
        const dungeon = beatKeeper(state.dungeon);
        return dungeon === state.dungeon ? state : { ...state, dungeon };
      });
    },

    addPlan(draft) {
      const added = addPlan(store.getState().planner, draft, createId(), clock.now());
      if (!added) return null;
      update((state) => ({ ...state, planner: added.planner }));
      return added.item;
    },

    editPlan(id, draft) {
      const planner = editPlan(store.getState().planner, id, draft);
      if (!planner) return false;
      update((state) => ({ ...state, planner }));
      return true;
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

    book,
    dev,
  };

  return { store, actions, clock };
}
