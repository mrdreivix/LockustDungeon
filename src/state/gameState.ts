import { STARTER_ARMORY, type ArmoryState } from '../domain/armory';
import { EMPTY_BOOK, type Book } from '../domain/book';
import { EMPTY_DUNGEON, type DungeonState } from '../domain/dungeon';
import type { StudyEntry } from '../domain/history';
import { EMPTY_PLANNER, type Planner } from '../domain/planner';
import type { ActiveSession } from '../domain/session';
import type { Millis } from '../domain/time';
import { EMPTY_WALLET, type Wallet } from '../domain/wallet';
import { NO_OUTFIT, type Outfit } from '../domain/wardrobe';

/** Everything that is saved between visits. Derived values (streak, fire…) are not stored. */
export interface GameState {
  /** The study session in progress, or `null` while Pufek rests. */
  readonly session: ActiveSession | null;
  /** Finished sessions, newest first. */
  readonly history: readonly StudyEntry[];
  readonly wallet: Wallet;
  /** Lifetime study time that counted towards rewards. */
  readonly totalStudyMs: Millis;
  /** What Pufek wears, chosen in the wardrobe. */
  readonly outfit: Outfit;
  /** What Pufek carries and what lies in the chest, in the armory. */
  readonly armory: ArmoryState;
  /** Rooms explored in the dungeons. */
  readonly dungeon: DungeonState;
  /** Tasks and dates to remember, in the salon calendar and the alchemist's book. */
  readonly planner: Planner;
  /** Flashcards, notes and study projects in the alchemist's book on the salon shelf. */
  readonly book: Book;
}

export const initialGameState: GameState = {
  session: null,
  history: [],
  wallet: EMPTY_WALLET,
  totalStudyMs: 0,
  outfit: NO_OUTFIT,
  armory: STARTER_ARMORY,
  dungeon: EMPTY_DUNGEON,
  planner: EMPTY_PLANNER,
  book: EMPTY_BOOK,
};
