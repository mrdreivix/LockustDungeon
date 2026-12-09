export const config = {
  /**
   * Developer panel (time skip, streak preview, reset). On in `npm run dev`,
   * off in production builds unless VITE_DEV_TOOLS=true is set.
   */
  devTools: import.meta.env.DEV || import.meta.env.VITE_DEV_TOOLS === 'true',
} as const;
