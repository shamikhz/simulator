"use client";

import { createContext, useContext, useCallback, useMemo, useSyncExternalStore } from "react";
import { DEFAULT_CURRENCY } from "@/lib/currency";
import { loadAppState, savePreferences } from "@/lib/storage";

const PREFS_EVENT = "whatiflab:prefs";
const SERVER_PREFS = JSON.stringify({ currency: DEFAULT_CURRENCY });

function subscribePrefs(callback) {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener(PREFS_EVENT, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(PREFS_EVENT, handler);
    window.removeEventListener("storage", handler);
  };
}

function getPrefsSnapshot() {
  const { state } = loadAppState();
  return JSON.stringify({
    currency: state.preferences?.currency || DEFAULT_CURRENCY,
  });
}

function getServerPrefsSnapshot() {
  return SERVER_PREFS;
}

const PreferencesContext = createContext({
  currency: DEFAULT_CURRENCY,
  setCurrency: () => {},
});

export function ThemeProvider({ children }) {
  const snapshotRaw = useSyncExternalStore(
    subscribePrefs,
    getPrefsSnapshot,
    getServerPrefsSnapshot
  );

  const { currency } = useMemo(() => {
    try {
      return JSON.parse(snapshotRaw);
    } catch {
      return { currency: DEFAULT_CURRENCY };
    }
  }, [snapshotRaw]);

  const setCurrency = useCallback((nextCode) => {
    savePreferences({ currency: nextCode });
    window.dispatchEvent(new Event(PREFS_EVENT));
  }, []);

  const value = useMemo(
    () => ({ currency, setCurrency }),
    [currency, setCurrency]
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function useAppPreferences() {
  return useContext(PreferencesContext);
}
