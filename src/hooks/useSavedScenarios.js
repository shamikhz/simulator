"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import {
  loadAppState,
  saveScenarioRecord,
  duplicateScenarioRecord,
  deleteScenarioRecord,
  clearAllScenarioRecords,
  exportScenariosPayload,
  importScenariosPayload,
} from "@/lib/storage";

const STORAGE_EVENT = "whatiflab:storage";
const SERVER_SNAPSHOT = JSON.stringify({
  hydrated: false,
  scenarios: [],
  recentIds: [],
  storageWarning: null,
});

function subscribeStorage(callback) {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener(STORAGE_EVENT, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(STORAGE_EVENT, handler);
    window.removeEventListener("storage", handler);
  };
}

function getClientSnapshot() {
  const res = loadAppState();
  return JSON.stringify({
    hydrated: true,
    scenarios: res.state.savedScenarios || [],
    recentIds: res.state.recentlyUsed || [],
    storageWarning: !res.ok && res.error ? res.error : null,
  });
}

function getServerSnapshot() {
  return SERVER_SNAPSHOT;
}

function notifyStorageChanged() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(STORAGE_EVENT));
  }
}

export function useSavedScenarios() {
  const raw = useSyncExternalStore(subscribeStorage, getClientSnapshot, getServerSnapshot);

  const parsed = useMemo(() => {
    try {
      return JSON.parse(raw);
    } catch {
      return { hydrated: false, scenarios: [], recentIds: [], storageWarning: null };
    }
  }, [raw]);

  const saveScenario = useCallback((payload) => {
    const res = saveScenarioRecord(payload);
    notifyStorageChanged();
    return res;
  }, []);

  const duplicateScenario = useCallback((id) => {
    const res = duplicateScenarioRecord(id);
    notifyStorageChanged();
    return res;
  }, []);

  const deleteScenario = useCallback((id) => {
    const res = deleteScenarioRecord(id);
    notifyStorageChanged();
    return res;
  }, []);

  const clearAll = useCallback(() => {
    const res = clearAllScenarioRecords();
    notifyStorageChanged();
    return res;
  }, []);

  const exportJson = useCallback(() => exportScenariosPayload(), []);

  const importJson = useCallback((rawText) => {
    const res = importScenariosPayload(rawText);
    if (res.ok) {
      notifyStorageChanged();
    }
    return res;
  }, []);

  return {
    scenarios: parsed.scenarios,
    recentIds: parsed.recentIds,
    hydrated: parsed.hydrated,
    storageWarning: parsed.storageWarning,
    refresh: notifyStorageChanged,
    saveScenario,
    duplicateScenario,
    deleteScenario,
    clearAll,
    exportJson,
    importJson,
  };
}
