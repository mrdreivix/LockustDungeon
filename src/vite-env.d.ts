/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Set to "true" to show the developer panel in a production build. */
  readonly VITE_DEV_TOOLS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
