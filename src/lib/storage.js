import { DEFAULT_CURRENCY, SUPPORTED_CURRENCY_CODES } from "@/lib/currency";

export const STORAGE_KEY = "knewif_state_v1";
const LEGACY_STORAGE_KEY = "whatiflab_state_v1";
export const SCHEMA_VERSION = 1;
const MAX_SAVED_SCENARIOS = 100;
const MAX_RECENT_SIMULATORS = 8;

const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

export function sanitizeText(value, maxLength = 120) {
  if (typeof value !== "string") return "";
  return value
    .replace(/[\u0000-\u001F\u007F<>]/g, "")
    .trim()
    .slice(0, maxLength);
}

/**
 * Recursively copies plain objects/arrays while dropping prototype-pollution keys.
 */
export function sanitizePlainValue(value, depth = 0) {
  if (depth > 5) return null;
  if (value === null || typeof value === "boolean" || typeof value === "number") {
    return typeof value === "number" && !Number.isFinite(value) ? 0 : value;
  }
  if (typeof value === "string") {
    return sanitizeText(value, 500);
  }
  if (Array.isArray(value)) {
    return value.slice(0, 200).map((item) => sanitizePlainValue(item, depth + 1));
  }
  if (typeof value === "object") {
    const clean = Object.create(null);
    for (const key of Object.keys(value)) {
      if (FORBIDDEN_KEYS.has(key)) continue;
      clean[key] = sanitizePlainValue(value[key], depth + 1);
    }
    return { ...clean };
  }
  return null;
}

export function createDefaultState() {
  return {
    version: SCHEMA_VERSION,
    preferences: {
      theme: "dark",
      currency: DEFAULT_CURRENCY,
    },
    recentlyUsed: [],
    savedScenarios: [],
  };
}

function isStorageAvailable() {
  try {
    if (typeof window === "undefined" || !window.localStorage) return false;
    const probeKey = "__knewif_probe__";
    window.localStorage.setItem(probeKey, "1");
    window.localStorage.removeItem(probeKey);
    return true;
  } catch {
    return false;
  }
}

function validateSavedScenarioRecord(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const id = sanitizeText(String(raw.id || ""), 64);
  const simulatorId = sanitizeText(String(raw.simulatorId || ""), 80);
  const category = sanitizeText(String(raw.category || ""), 32);
  const slug = sanitizeText(String(raw.slug || ""), 80);
  const name = sanitizeText(String(raw.name || ""), 100);

  if (!id || !simulatorId || !category || !slug || !name) return null;
  if (!["career", "money", "business"].includes(category)) return null;
  if (!raw.inputs || typeof raw.inputs !== "object" || Array.isArray(raw.inputs)) return null;

  const cleanInputs = {};
  for (const key of Object.keys(raw.inputs)) {
    if (FORBIDDEN_KEYS.has(key)) continue;
    const val = raw.inputs[key];
    if (typeof val === "number" && Number.isFinite(val)) {
      cleanInputs[key] = val;
    } else if (typeof val === "string") {
      cleanInputs[key] = sanitizeText(val, 80);
    } else if (typeof val === "boolean") {
      cleanInputs[key] = val;
    }
  }

  const currency = SUPPORTED_CURRENCY_CODES.includes(raw.currency)
    ? raw.currency
    : DEFAULT_CURRENCY;

  const horizonMonths = [3, 6, 12, 24].includes(Number(raw.horizonMonths))
    ? Number(raw.horizonMonths)
    : 12;

  return {
    id,
    simulatorId,
    category,
    slug,
    name,
    notes: sanitizeText(String(raw.notes || ""), 300),
    presetKey: sanitizeText(String(raw.presetKey || "custom"), 32),
    horizonMonths,
    currency,
    inputs: cleanInputs,
    summaryMetric:
      raw.summaryMetric && typeof raw.summaryMetric === "object"
        ? {
            label: sanitizeText(String(raw.summaryMetric.label || ""), 80),
            value:
              typeof raw.summaryMetric.value === "number" && Number.isFinite(raw.summaryMetric.value)
                ? raw.summaryMetric.value
                : 0,
            format: sanitizeText(String(raw.summaryMetric.format || "currency"), 24),
          }
        : null,
    createdAt: sanitizeText(String(raw.createdAt || new Date().toISOString()), 40),
    updatedAt: sanitizeText(String(raw.updatedAt || new Date().toISOString()), 40),
  };
}

export function migrateState(parsed) {
  const base = createDefaultState();
  if (!parsed || typeof parsed !== "object") return base;

  const clean = sanitizePlainValue(parsed);
  if (!clean || typeof clean !== "object") return base;

  if (clean.preferences && typeof clean.preferences === "object") {
    base.preferences.theme = clean.preferences.theme === "light" ? "light" : "dark";
    base.preferences.currency = SUPPORTED_CURRENCY_CODES.includes(clean.preferences.currency)
      ? clean.preferences.currency
      : DEFAULT_CURRENCY;
  }

  if (Array.isArray(clean.recentlyUsed)) {
    base.recentlyUsed = clean.recentlyUsed
      .filter((item) => typeof item === "string" && item.length > 0)
      .map((item) => sanitizeText(item, 80))
      .slice(0, MAX_RECENT_SIMULATORS);
  }

  const rawScenarios = Array.isArray(clean.savedScenarios)
    ? clean.savedScenarios
    : Array.isArray(clean.scenarios)
      ? clean.scenarios
      : [];

  base.savedScenarios = rawScenarios
    .map(validateSavedScenarioRecord)
    .filter(Boolean)
    .slice(0, MAX_SAVED_SCENARIOS);

  return base;
}

export function loadAppState() {
  if (!isStorageAvailable()) {
    return { ok: false, state: createDefaultState(), error: "LocalStorage unavailable." };
  }
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ||
      window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) {
      return { ok: true, state: createDefaultState(), error: null };
    }
    const parsed = JSON.parse(raw);
    const migrated = migrateState(parsed);
    return { ok: true, state: migrated, error: null };
  } catch {
    return {
      ok: false,
      state: createDefaultState(),
      error: "Saved browser data could not be parsed; using a clean state.",
    };
  }
}

export function persistAppState(state) {
  if (!isStorageAvailable()) {
    return { ok: false, error: "LocalStorage is unavailable in this browser session." };
  }
  try {
    const safeState = migrateState(state);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(safeState));
    return { ok: true, error: null };
  } catch {
    return {
      ok: false,
      error: "Could not save to browser storage (quota exceeded or restricted).",
    };
  }
}

export function savePreferences(partialPrefs) {
  const { state } = loadAppState();
  const nextState = {
    ...state,
    preferences: {
      theme: partialPrefs.theme === "light" ? "light" : partialPrefs.theme === "dark" ? "dark" : state.preferences.theme,
      currency: SUPPORTED_CURRENCY_CODES.includes(partialPrefs.currency)
        ? partialPrefs.currency
        : state.preferences.currency,
    },
  };
  persistAppState(nextState);
  return nextState.preferences;
}

export function recordRecentSimulator(simulatorId) {
  const cleanId = sanitizeText(simulatorId, 80);
  if (!cleanId) return [];
  const { state } = loadAppState();
  const nextRecent = [cleanId, ...state.recentlyUsed.filter((id) => id !== cleanId)].slice(
    0,
    MAX_RECENT_SIMULATORS
  );
  persistAppState({ ...state, recentlyUsed: nextRecent });
  return nextRecent;
}

export function generateScenarioId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `scn_${crypto.randomUUID()}`;
  }
  return `scn_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function saveScenarioRecord(scenarioInput) {
  const { state } = loadAppState();
  const now = new Date().toISOString();
  const record = validateSavedScenarioRecord({
    ...scenarioInput,
    id: scenarioInput.id || generateScenarioId(),
    createdAt: scenarioInput.createdAt || now,
    updatedAt: now,
  });

  if (!record) {
    return { ok: false, error: "Invalid scenario payload.", scenarios: state.savedScenarios };
  }

  const existingIndex = state.savedScenarios.findIndex((item) => item.id === record.id);
  const nextScenarios = [...state.savedScenarios];
  if (existingIndex >= 0) {
    nextScenarios[existingIndex] = { ...record, createdAt: nextScenarios[existingIndex].createdAt };
  } else {
    nextScenarios.unshift(record);
  }

  const trimmed = nextScenarios.slice(0, MAX_SAVED_SCENARIOS);
  const result = persistAppState({ ...state, savedScenarios: trimmed });
  return { ok: result.ok, error: result.error, record, scenarios: trimmed };
}

export function duplicateScenarioRecord(scenarioId) {
  const { state } = loadAppState();
  const source = state.savedScenarios.find((s) => s.id === scenarioId);
  if (!source) return { ok: false, error: "Scenario not found.", scenarios: state.savedScenarios };

  const copy = {
    ...source,
    id: generateScenarioId(),
    name: sanitizeText(`${source.name} (Copy)`, 100),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const nextScenarios = [copy, ...state.savedScenarios].slice(0, MAX_SAVED_SCENARIOS);
  const result = persistAppState({ ...state, savedScenarios: nextScenarios });
  return { ok: result.ok, error: result.error, record: copy, scenarios: nextScenarios };
}

export function deleteScenarioRecord(scenarioId) {
  const { state } = loadAppState();
  const nextScenarios = state.savedScenarios.filter((s) => s.id !== scenarioId);
  const result = persistAppState({ ...state, savedScenarios: nextScenarios });
  return { ok: result.ok, error: result.error, scenarios: nextScenarios };
}

export function clearAllScenarioRecords() {
  const { state } = loadAppState();
  const result = persistAppState({ ...state, savedScenarios: [] });
  return { ok: result.ok, error: result.error, scenarios: [] };
}

export function exportScenariosPayload() {
  const { state } = loadAppState();
  return JSON.stringify(
    {
      app: "Knewif",
      version: SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      savedScenarios: state.savedScenarios,
    },
    null,
    2
  );
}

export function importScenariosPayload(rawJsonText) {
  if (typeof rawJsonText !== "string" || rawJsonText.trim().length === 0) {
    return { ok: false, error: "Import file is empty.", importedCount: 0, scenarios: [] };
  }
  if (rawJsonText.length > 2_000_000) {
    return { ok: false, error: "Import file exceeds 2 MB limit.", importedCount: 0, scenarios: [] };
  }

  let parsed;
  try {
    parsed = JSON.parse(rawJsonText);
  } catch {
    return { ok: false, error: "Invalid JSON format.", importedCount: 0, scenarios: [] };
  }

  const sanitized = sanitizePlainValue(parsed);
  const candidateList = Array.isArray(sanitized)
    ? sanitized
    : sanitized && Array.isArray(sanitized.savedScenarios)
      ? sanitized.savedScenarios
      : null;

  if (!candidateList) {
    return {
      ok: false,
      error: "JSON does not contain a valid savedScenarios list.",
      importedCount: 0,
      scenarios: [],
    };
  }

  const validRecords = candidateList
    .map((item) =>
      validateSavedScenarioRecord({
        ...item,
        id: generateScenarioId(),
      })
    )
    .filter(Boolean);

  if (validRecords.length === 0) {
    return {
      ok: false,
      error: "No valid scenario records were found in the imported file.",
      importedCount: 0,
      scenarios: [],
    };
  }

  const { state } = loadAppState();
  const merged = [...validRecords, ...state.savedScenarios].slice(0, MAX_SAVED_SCENARIOS);
  const res = persistAppState({ ...state, savedScenarios: merged });
  return {
    ok: res.ok,
    error: res.error,
    importedCount: validRecords.length,
    scenarios: merged,
  };
}
