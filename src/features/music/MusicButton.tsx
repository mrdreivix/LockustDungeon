import { pl } from '../../i18n/pl';
import { cx } from '../../ui/cx';
import { LineIcon } from '../../ui/icons/LineIcon';
import styles from './MusicButton.module.css';
import { useMusic } from './musicContext';
import { MUSIC_TOGGLE_ATTRIBUTE } from './musicPlayer';

/**
 * Round switch in the top bar: background music on or off. Music that is on but still waiting
 * for the page to be touched starts with a press of it.
 */
export function MusicButton() {
  const { available, enabled, waiting, toggle } = useMusic();
  if (!available) return null;
  return (
    <button
      type="button"
      className={cx(styles.button, !enabled && styles.off)}
      aria-pressed={enabled}
      aria-label={pl.music.label}
      title={enabled && !waiting ? pl.music.turnOff : pl.music.turnOn}
      onClick={toggle}
      {...{ [MUSIC_TOGGLE_ATTRIBUTE]: '' }}
    >
      <LineIcon name={enabled ? 'music' : 'musicOff'} size={20} />
    </button>
  );
}
