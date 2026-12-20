/** Web build: secure-store isn't available in browsers, so use localStorage. */
export const storage = {
  get: async (key: string) => (typeof window === "undefined" ? null : window.localStorage.getItem(key)),
  set: async (key: string, value: string) => window.localStorage.setItem(key, value),
  remove: async (key: string) => window.localStorage.removeItem(key),
};
