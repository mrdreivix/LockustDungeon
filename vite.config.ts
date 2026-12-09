import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Relative asset paths: the build works from any folder, static hosting
  // and later inside a mobile wrapper (Capacitor).
  base: './',
});
