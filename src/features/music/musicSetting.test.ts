import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createMemoryStorage, type KeyValueStorage } from '../../state/storage';
import { MUSIC_SETTING_KEY, readMusicEnabled, writeMusicEnabled } from './musicSetting';

describe('music setting', () => {
  it('plays music until the player turns it off', () => {
    assert.equal(readMusicEnabled(createMemoryStorage()), true);
    assert.equal(readMusicEnabled(createMemoryStorage({ [MUSIC_SETTING_KEY]: 'off' })), false);
    assert.equal(readMusicEnabled(createMemoryStorage({ [MUSIC_SETTING_KEY]: 'on' })), true);
  });

  it('remembers the choice', () => {
    const storage = createMemoryStorage();
    writeMusicEnabled(storage, false);
    assert.equal(readMusicEnabled(storage), false);
    writeMusicEnabled(storage, true);
    assert.equal(readMusicEnabled(storage), true);
  });

  it('keeps working when the storage refuses', () => {
    const broken: KeyValueStorage = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    };
    assert.equal(readMusicEnabled(broken), true);
    assert.doesNotThrow(() => writeMusicEnabled(broken, false));
  });
});
