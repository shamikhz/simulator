"use client";

import { useState, useMemo, useCallback, useEffect } from "react";
import { getDefaultInputs, validateSimulatorInputs } from "@/lib/validation";
import { recordRecentSimulator, loadAppState } from "@/lib/storage";

function resolveInitialWorkspaceState(simulator, defaultInputs, initialScenarioId) {
  if (initialScenarioId && typeof window !== "undefined") {
    const { state } = loadAppState();
    const match = state.savedScenarios.find(
      (s) => s.id === initialScenarioId && s.simulatorId === simulator.id
    );
    if (match && match.inputs) {
      const merged = { ...defaultInputs, ...match.inputs };
      return {
        inputs: merged,
        rawInputs: merged,
        horizonMonths: match.horizonMonths || simulator.defaultHorizon || 12,
        presetKey: match.presetKey || "custom",
        loadedScenarioName: match.name,
      };
    }
  }
  return {
    inputs: defaultInputs,
    rawInputs: Object.fromEntries(Object.entries(defaultInputs).map(([k, v]) => [k, v])),
    horizonMonths: simulator.defaultHorizon || 12,
    presetKey: "moderate",
    loadedScenarioName: null,
  };
}

export function useSimulatorState(simulator, initialScenarioId = null) {
  const defaultInputs = useMemo(() => getDefaultInputs(simulator.inputs), [simulator.inputs]);

  const [initialState] = useState(() =>
    resolveInitialWorkspaceState(simulator, defaultInputs, initialScenarioId)
  );

  const [inputs, setInputs] = useState(initialState.inputs);
  const [rawInputs, setRawInputs] = useState(initialState.rawInputs);
  const [horizonMonths, setHorizonMonths] = useState(initialState.horizonMonths);
  const [presetKey, setPresetKey] = useState(initialState.presetKey);
  const [loadedScenarioName, setLoadedScenarioName] = useState(initialState.loadedScenarioName);

  useEffect(() => {
    recordRecentSimulator(simulator.id);
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, [simulator.id]);

  const validation = useMemo(
    () => validateSimulatorInputs(simulator.inputs, rawInputs),
    [simulator.inputs, rawInputs]
  );

  const baselineResult = useMemo(() => {
    const moderateOverrides = simulator.presets?.moderate?.overrides || {};
    const baselineInputs = { ...defaultInputs, ...moderateOverrides };
    return simulator.calculate(baselineInputs, { horizonMonths });
  }, [simulator, defaultInputs, horizonMonths]);

  const currentResult = useMemo(() => {
    if (!validation.valid) {
      return {
        valid: false,
        errors: validation.errors,
        primaryOutcome: baselineResult.primaryOutcome,
        secondaryMetrics: baselineResult.secondaryMetrics,
        comparisonOptions: baselineResult.comparisonOptions,
        timeline: baselineResult.timeline,
        chartConfig: baselineResult.chartConfig,
        outcomes: baselineResult.outcomes,
        insights: baselineResult.insights,
        formulaBreakdown: baselineResult.formulaBreakdown,
      };
    }
    return simulator.calculate(validation.normalized, { horizonMonths });
  }, [validation, simulator, horizonMonths, baselineResult]);

  const updateField = useCallback((key, nextValue) => {
    setRawInputs((prev) => ({ ...prev, [key]: nextValue }));
    setInputs((prev) => ({ ...prev, [key]: nextValue }));
    setPresetKey("custom");
  }, []);

  const applyPreset = useCallback(
    (key) => {
      const preset = simulator.presets?.[key];
      if (!preset) return;
      const next = { ...defaultInputs, ...(preset.overrides || {}) };
      setRawInputs(next);
      setInputs(next);
      setPresetKey(key);
    },
    [simulator.presets, defaultInputs]
  );

  const resetToDefaults = useCallback(() => {
    setRawInputs(defaultInputs);
    setInputs(defaultInputs);
    setHorizonMonths(simulator.defaultHorizon || 12);
    setPresetKey("moderate");
    setLoadedScenarioName(null);
  }, [defaultInputs, simulator.defaultHorizon]);

  const presetResults = useMemo(() => {
    const out = {};
    for (const key of ["conservative", "moderate", "optimistic"]) {
      const preset = simulator.presets?.[key];
      if (!preset) continue;
      const merged = { ...defaultInputs, ...(preset.overrides || {}) };
      out[key] = {
        key,
        label: preset.label,
        description: preset.description,
        result: simulator.calculate(merged, { horizonMonths }),
      };
    }
    return out;
  }, [simulator, defaultInputs, horizonMonths]);

  return {
    inputs,
    rawInputs,
    horizonMonths,
    setHorizonMonths,
    presetKey,
    loadedScenarioName,
    validation,
    currentResult,
    baselineResult,
    presetResults,
    updateField,
    applyPreset,
    resetToDefaults,
  };
}
