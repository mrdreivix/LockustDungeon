import type { KeyValueStorage } from '../../state/storage';

/** The player's choice about the background music — kept apart from the game's save. */
export const MUSIC_SETTING_KEY = 'skupiaki.music';

/** Music plays unless the player has turned it off. */
export function readMusicEnabled(storage: KeyValueStorage): boolean {
  try {
    return storage.getItem(MUSIC_SETTING_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function writeMusicEnabled(storage: KeyValueStorage, enabled: boolean): void {
  try {
    storage.setItem(MUSIC_SETTING_KEY, enabled ? 'on' : 'off');
  } catch {
    // storage refused: the choice lasts until the page is closed
  }
}
