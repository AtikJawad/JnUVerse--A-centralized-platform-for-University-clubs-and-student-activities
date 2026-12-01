/**
 * Where the sign-in tokens live — showcase Phase 6 ("Remember me").
 *
 * "Remember me" ticked: localStorage (stays signed in after the browser closes, the old behaviour).
 * Not ticked: sessionStorage (signed out when the browser closes; safer on lab and shared computers).
 * Reads check both, so existing sessions and the test scripts (which use localStorage) keep working.
 */
const KEYS = ["access_token", "refresh_token", "user"];

/** The storage the current session lives in (sessionStorage only when that is where the tokens are). */
const current = () =>
  sessionStorage.getItem("refresh_token") || sessionStorage.getItem("access_token") ? sessionStorage : localStorage;

const tokenStore = {
  get: (key) => localStorage.getItem(key) ?? sessionStorage.getItem(key),

  /** Update a value in the storage the session already uses (token refresh, user update). */
  set: (key, value) => current().setItem(key, value),

  /** Start a new session after login. */
  start({ access, refresh, remember }) {
    tokenStore.clear();
    const store = remember ? localStorage : sessionStorage;
    store.setItem("access_token", access);
    store.setItem("refresh_token", refresh);
  },

  clear: () =>
    KEYS.forEach((key) => {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    }),
};

export default tokenStore;
