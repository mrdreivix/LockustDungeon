import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import musicUrl from './assets/music/keepers-quiet-hour.mp3';
import { systemClock } from './domain/time';
import { createMusicPlayer } from './features/music/musicPlayer';
import { MusicProvider } from './features/music/MusicProvider';
import { createAudioOutput } from './features/sound/audioOutput';
import { createGameSounds } from './features/sound/gameSounds';
import { SoundProvider } from './features/sound/SoundProvider';
import { createId } from './lib/id';
import { startAutosave } from './state/autosave';
import { createGame } from './state/game';
import { createPersistence } from './state/persistence';
import { GameProvider } from './state/react/GameProvider';
import { browserStorage } from './state/storage';
import './styles/fonts.css';
import './styles/tokens.css';
import './styles/global.css';

// Composition root: the only place that wires real browser services into the game.
const storage = browserStorage();
const persistence = createPersistence(storage);
const game = createGame({ clock: systemClock, createId, initialState: persistence.load() });
startAutosave(game.store, persistence);
const music = createMusicPlayer(musicUrl, storage);
const sounds = createGameSounds(createAudioOutput());

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root element in index.html');

createRoot(root).render(
  <StrictMode>
    <GameProvider game={game}>
      <MusicProvider player={music}>
        <SoundProvider sounds={sounds}>
          <App />
        </SoundProvider>
      </MusicProvider>
    </GameProvider>
  </StrictMode>,
);
