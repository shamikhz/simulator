"use client";

import { useState } from "react";
import Link from "next/link";
import { BookmarkPlus, Copy, Printer, GitCompareArrows, Clock, Check, Download } from "lucide-react";
import { useAppPreferences } from "@/components/layout/ThemeProvider";
import { useSimulatorState } from "@/hooks/useSimulatorState";
import { useSavedScenarios } from "@/hooks/useSavedScenarios";
import { InputPanel } from "@/components/inputs/InputPanel";
import { ResultsPanel } from "@/components/results/ResultsPanel";
import { InsightsPanel } from "@/components/results/InsightsPanel";
import { MethodologySection } from "@/components/simulator/MethodologySection";
import { Toast } from "@/components/shared/Toast";
import { formatMetricValue } from "@/utils/format";

export function SimulatorWorkspace({ simulator, initialScenarioId = null }) {
  const { currency } = useAppPreferences();
  const {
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
  } = useSimulatorState(simulator, initialScenarioId);

  const { saveScenario } = useSavedScenarios();
  const [scenarioName, setScenarioName] = useState("");
  const [showSaveBar, setShowSaveBar] = useState(false);
  const [toast, setToast] = useState(null);

  const handleSave = (asDuplicate = false) => {
    if (!validation.valid) {
      setToast({ tone: "error", message: "Fix validation errors before saving this scenario." });
      return;
    }
    const cleanName =
      scenarioName.trim() ||
      `${simulator.shortTitle} (${presetKey.charAt(0).toUpperCase() + presetKey.slice(1)}, ${horizonMonths}m)${asDuplicate ? " Copy" : ""}`;

    const res = saveScenario({
      simulatorId: simulator.id,
      category: simulator.category,
      slug: simulator.slug,
      name: cleanName,
      presetKey,
      horizonMonths,
      currency,
      inputs: validation.normalized,
      summaryMetric: {
        label: currentResult.primaryOutcome.label,
        value: currentResult.primaryOutcome.value,
        format: currentResult.primaryOutcome.format,
      },
    });

    if (res.ok) {
      setShowSaveBar(false);
      setScenarioName("");
      setToast({ tone: "success", message: `Saved "${res.record.name}" to your browser.` });
    } else {
      setToast({ tone: "error", message: res.error || "Could not save scenario." });
    }
  };

  const handleExportReport = () => {
    if (!validation.valid) {
      setToast({ tone: "error", message: "Fix validation errors before exporting." });
      return;
    }
    const payload = {
      app: "What If Lab",
      simulatorId: simulator.id,
      title: simulator.title,
      exportedAt: new Date().toISOString(),
      horizonMonths,
      currency,
      presetKey,
      inputs: validation.normalized,
      primaryOutcome: currentResult.primaryOutcome,
      secondaryMetrics: currentResult.secondaryMetrics,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${simulator.slug}-${horizonMonths}m-report.json`;
    a.click();
    URL.revokeObjectURL(url);
    setToast({ tone: "success", message: "Exported simulation report JSON." });
  };

  return (
    <div>
      {/* Workspace Header & Action Controls */}
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide"
              style={{
                backgroundColor: "var(--accent-primary-soft)",
                color: "var(--accent-primary)",
              }}
            >
              {simulator.category} simulator
            </span>
            {loadedScenarioName && (
              <span
                className="rounded-full border px-2.5 py-0.5 text-xs font-medium"
                style={{
                  borderColor: "var(--accent-secondary)",
                  color: "var(--accent-secondary)",
                }}
              >
                Loaded: {loadedScenarioName}
              </span>
            )}
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl" style={{ color: "var(--text-primary)" }}>
            {simulator.title}
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm sm:text-base" style={{ color: "var(--text-secondary)" }}>
            {simulator.tagline}
          </p>
        </div>

        {/* Action toolbar */}
        <div className="no-print flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowSaveBar((s) => !s)}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white transition-colors sm:text-sm"
            style={{ backgroundColor: "var(--accent-primary)" }}
          >
            <BookmarkPlus className="h-4 w-4" aria-hidden="true" />
            Save Scenario
          </button>

          <button
            type="button"
            onClick={() => handleSave(true)}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium sm:text-sm"
            style={{
              borderColor: "var(--border-strong)",
              backgroundColor: "var(--bg-secondary)",
              color: "var(--text-primary)",
            }}
          >
            <Copy className="h-4 w-4" aria-hidden="true" />
            Duplicate
          </button>

          <Link
            href={`/compare?sim=${simulator.id}`}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium sm:text-sm"
            style={{
              borderColor: "var(--border-strong)",
              backgroundColor: "var(--bg-secondary)",
              color: "var(--text-primary)",
            }}
          >
            <GitCompareArrows className="h-4 w-4" aria-hidden="true" />
            Compare
          </Link>

          <button
            type="button"
            onClick={handleExportReport}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium sm:text-sm"
            style={{
              borderColor: "var(--border-strong)",
              backgroundColor: "var(--bg-secondary)",
              color: "var(--text-primary)",
            }}
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium sm:text-sm"
            style={{
              borderColor: "var(--border-strong)",
              backgroundColor: "var(--bg-secondary)",
              color: "var(--text-primary)",
            }}
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            Print
          </button>
        </div>
      </div>

      {/* Inline Save Scenario Bar */}
      {showSaveBar && (
        <div
          className="no-print mb-6 flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center"
          style={{
            borderColor: "var(--accent-primary)",
            backgroundColor: "var(--bg-secondary)",
          }}
        >
          <label htmlFor="scenario-name-input" className="sr-only">
            Scenario name
          </label>
          <input
            id="scenario-name-input"
            type="text"
            value={scenarioName}
            onChange={(e) => setScenarioName(e.target.value)}
            placeholder={`e.g. ${simulator.shortTitle} — Plan A`}
            maxLength={90}
            className="min-h-10 flex-1 rounded-xl border px-3 py-2 text-sm"
            style={{
              backgroundColor: "var(--bg-primary)",
              borderColor: "var(--border-strong)",
              color: "var(--text-primary)",
            }}
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleSave(false)}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold text-white"
              style={{ backgroundColor: "var(--accent-primary)" }}
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              Confirm Save
            </button>
            <button
              type="button"
              onClick={() => setShowSaveBar(false)}
              className="min-h-10 rounded-xl border px-3 py-2 text-sm"
              style={{ borderColor: "var(--border-subtle)", color: "var(--text-muted)" }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Presets & Horizon Controls */}
      <div
        className="no-print mb-6 flex flex-col justify-between gap-4 rounded-2xl border p-4 sm:flex-row sm:items-center"
        style={{
          borderColor: "var(--border-subtle)",
          backgroundColor: "var(--bg-secondary)",
        }}
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
            Quick Presets:
          </span>
          {["conservative", "moderate", "optimistic"].map((key) => {
            const preset = simulator.presets?.[key];
            if (!preset) return null;
            const active = presetKey === key;
            const handleExportReport = () => {
    if (!validation.valid) {
      setToast({ tone: "error", message: "Fix validation errors before exporting." });
      return;
    }
    const payload = {
      app: "What If Lab",
      simulatorId: simulator.id,
      title: simulator.title,
      exportedAt: new Date().toISOString(),
      horizonMonths,
      currency,
      presetKey,
      inputs: validation.normalized,
      primaryOutcome: currentResult.primaryOutcome,
      secondaryMetrics: currentResult.secondaryMetrics,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${simulator.slug}-${horizonMonths}m-report.json`;
    a.click();
    URL.revokeObjectURL(url);
    setToast({ tone: "success", message: "Exported simulation report JSON." });
  };

  return (
              <button
                key={key}
                type="button"
                onClick={() => applyPreset(key)}
                title={preset.description}
                className="min-h-9 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors"
                style={{
                  borderColor: active ? "var(--accent-primary)" : "var(--border-subtle)",
                  backgroundColor: active ? "var(--accent-primary-soft)" : "var(--bg-primary)",
                  color: active ? "var(--text-primary)" : "var(--text-secondary)",
                }}
              >
                {preset.label}
              </button>
            );
          })}
          {presetKey === "custom" && (
            <span
              className="rounded-lg px-2.5 py-1 text-xs font-medium"
              style={{ backgroundColor: "var(--accent-secondary-soft)", color: "var(--accent-secondary)" }}
            >
              Custom Scenario
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            Time Length:
          </span>
          {(simulator.supportedHorizons || [3, 6, 12, 24]).map((m) => {
            const active = horizonMonths === m;
            const handleExportReport = () => {
    if (!validation.valid) {
      setToast({ tone: "error", message: "Fix validation errors before exporting." });
      return;
    }
    const payload = {
      app: "What If Lab",
      simulatorId: simulator.id,
      title: simulator.title,
      exportedAt: new Date().toISOString(),
      horizonMonths,
      currency,
      presetKey,
      inputs: validation.normalized,
      primaryOutcome: currentResult.primaryOutcome,
      secondaryMetrics: currentResult.secondaryMetrics,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${simulator.slug}-${horizonMonths}m-report.json`;
    a.click();
    URL.revokeObjectURL(url);
    setToast({ tone: "success", message: "Exported simulation report JSON." });
  };

  return (
              <button
                key={m}
                type="button"
                onClick={() => setHorizonMonths(m)}
                className="min-h-9 rounded-lg border px-2.5 py-1.5 text-xs font-semibold tabular-nums"
                style={{
                  borderColor: active ? "var(--accent-secondary)" : "var(--border-subtle)",
                  backgroundColor: active ? "var(--accent-secondary-soft)" : "var(--bg-primary)",
                  color: active ? "var(--text-primary)" : "var(--text-secondary)",
                }}
              >
                {m}m
              </button>
            );
          })}
        </div>
      </div>

      {/* Mobile Sticky Outcome Summary */}
      <div
        className="no-print sticky top-16 z-30 mb-4 flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 backdrop-blur-md lg:hidden"
        style={{
          backgroundColor: "color-mix(in srgb, var(--bg-secondary) 92%, transparent)",
          borderColor: "var(--border-strong)",
        }}
      >
        <div className="min-w-0">
          <p className="truncate text-[11px] font-medium" style={{ color: "var(--text-muted)" }}>
            {currentResult.primaryOutcome.label}
          </p>
          <p className="text-base font-bold tabular-nums" style={{ color: "var(--text-primary)" }}>
            {formatMetricValue(
              currentResult.primaryOutcome.value,
              currentResult.primaryOutcome.format,
              currency
            )}
          </p>
        </div>
        <a
          href="#results-panel-heading"
          className="shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-semibold"
          style={{ backgroundColor: "var(--accent-primary-soft)", color: "var(--accent-primary)" }}
        >
          View Results
        </a>
      </div>

      {/* 3-Part Workspace Grid: Inputs | Results | Insights */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-4">
          <InputPanel
            inputSchemas={simulator.inputs}
            rawInputs={rawInputs}
            errors={validation.errors}
            currency={currency}
            onFieldChange={updateField}
            onReset={resetToDefaults}
          />
        </div>

        <div className="lg:col-span-5">
          <ResultsPanel
            simulator={simulator}
            result={currentResult}
            presetResults={presetResults}
            currency={currency}
            horizonMonths={horizonMonths}
            hasValidationErrors={!validation.valid}
          />
        </div>

        <div className="lg:col-span-3">
          <InsightsPanel
            result={currentResult}
            baselineResult={baselineResult}
            presetKey={presetKey}
            currency={currency}
          />
        </div>
      </div>

      <MethodologySection simulator={simulator} />

      <Toast
        message={toast?.message}
        tone={toast?.tone}
        onDismiss={() => setToast(null)}
      />
    </div>
  );
}
