"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { ArrowRight, GitCompareArrows } from "lucide-react";
import { ALL_SIMULATORS, getSimulatorById, getSimulatorUrl } from "@/data/simulators";
import { getDefaultInputs, validateSimulatorInputs } from "@/lib/validation";
import { useAppPreferences } from "@/components/layout/ThemeProvider";
import { useSavedScenarios } from "@/hooks/useSavedScenarios";
import { formatMetricValue } from "@/utils/format";

const DynamicComparisonChart = dynamic(
  () =>
    import("recharts").then((mod) => {
      const { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } = mod;
      return function ComparisonBarChart({ data, currency, format }) {
        return (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} margin={{ top: 10, right: 16, left: 4, bottom: 8 }}>
                <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" stroke="var(--chart-axis)" tick={{ fill: "var(--chart-axis)", fontSize: 12 }} />
                <YAxis
                  stroke="var(--chart-axis)"
                  tick={{ fill: "var(--chart-axis)", fontSize: 11 }}
                  tickFormatter={(v) => formatMetricValue(v, format === "currency" || format === "signedCurrency" ? "compactCurrency" : format, currency)}
                  width={72}
                />
                <Tooltip
                  formatter={(value) => formatMetricValue(Number(value), format, currency)}
                  contentStyle={{
                    backgroundColor: "var(--bg-secondary)",
                    borderColor: "var(--border-strong)",
                    color: "var(--text-primary)",
                    borderRadius: "12px",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="value" fill="var(--accent-primary)" radius={[6, 6, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        );
      };
    }),
  { ssr: false }
);

export function ScenarioComparisonView() {
  const searchParams = useSearchParams();
  const initialSimId = searchParams?.get("sim") || "job-vs-freelancing";
  const { currency } = useAppPreferences();
  const { scenarios } = useSavedScenarios();

  const [selectedSimId, setSelectedSimId] = useState(() =>
    getSimulatorById(initialSimId) ? initialSimId : "job-vs-freelancing"
  );

  const simulator = useMemo(() => getSimulatorById(selectedSimId) || ALL_SIMULATORS[0], [selectedSimId]);
  const [horizonMonths, setHorizonMonths] = useState(simulator.defaultHorizon || 12);

  const handleSelectSimulator = (nextId) => {
    setSelectedSimId(nextId);
    const nextSim = getSimulatorById(nextId);
    if (nextSim) {
      setHorizonMonths(nextSim.defaultHorizon || 12);
    }
  };

  const defaultInputs = useMemo(() => getDefaultInputs(simulator.inputs), [simulator.inputs]);

  const matchingSaved = useMemo(
    () => scenarios.filter((s) => s.simulatorId === simulator.id),
    [scenarios, simulator.id]
  );

  const comparedRows = useMemo(() => {
    const rows = ["conservative", "moderate", "optimistic"]
      .map((key) => {
        const preset = simulator.presets?.[key];
        if (!preset) return null;
        const merged = { ...defaultInputs, ...(preset.overrides || {}) };
        return {
          id: `preset_${key}`,
          name: `${preset.label} Preset`,
          tag: "Built-in",
          subtitle: preset.description,
          result: simulator.calculate(merged, { horizonMonths }),
        };
      })
      .filter(Boolean);

    for (const saved of matchingSaved.slice(0, 4)) {
      const merged = { ...defaultInputs, ...(saved.inputs || {}) };
      const check = validateSimulatorInputs(simulator.inputs, merged);
      if (!check.valid) continue;
      rows.push({
        id: saved.id,
        name: saved.name,
        tag: "Saved",
        subtitle: `Saved (${saved.horizonMonths}m original)`,
        result: simulator.calculate(check.normalized, { horizonMonths }),
      });
    }

    return rows;
  }, [simulator, defaultInputs, horizonMonths, matchingSaved]);

  const chartData = useMemo(
    () =>
      comparedRows.map((row) => ({
        name: row.name.replace(" Preset", ""),
        value: row.result.primaryOutcome.value,
      })),
    [comparedRows]
  );

  const primaryFormat = comparedRows[0]?.result?.primaryOutcome?.format || "currency";

  return (
    <div className="space-y-6">
      <div className="surface-card flex flex-col gap-4 rounded-2xl p-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex-1">
          <label htmlFor="compare-sim-select" className="block text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
            Select Simulator to Compare
          </label>
          <select
            id="compare-sim-select"
            value={simulator.id}
            onChange={(e) => handleSelectSimulator(e.target.value)}
            className="mt-2 min-h-11 w-full max-w-md rounded-xl border px-3 py-2 text-sm font-medium"
            style={{
              backgroundColor: "var(--bg-primary)",
              borderColor: "var(--border-strong)",
              color: "var(--text-primary)",
            }}
          >
            {ALL_SIMULATORS.map((s) => (
              <option key={s.id} value={s.id}>
                [{s.category.toUpperCase()}] {s.title}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5">
            {(simulator.supportedHorizons || [3, 6, 12, 24]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setHorizonMonths(m)}
                className="min-h-9 rounded-lg border px-2.5 py-1.5 text-xs font-semibold tabular-nums"
                style={{
                  borderColor: horizonMonths === m ? "var(--accent-secondary)" : "var(--border-subtle)",
                  backgroundColor: horizonMonths === m ? "var(--accent-secondary-soft)" : "var(--bg-primary)",
                  color: "var(--text-primary)",
                }}
              >
                {m}m
              </button>
            ))}
          </div>

          <Link
            href={getSimulatorUrl(simulator)}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
            style={{ backgroundColor: "var(--accent-primary)" }}
          >
            Open Workspace
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Comparison Bar Chart */}
      <div className="surface-card rounded-2xl p-5 sm:p-6">
        <div className="mb-4 flex items-center gap-2">
          <GitCompareArrows className="h-5 w-5" style={{ color: "var(--accent-secondary)" }} aria-hidden="true" />
          <div>
            <h2 className="text-base font-semibold sm:text-lg" style={{ color: "var(--text-primary)" }}>
              {comparedRows[0]?.result?.primaryOutcome?.label || "Primary Outcome"} ({horizonMonths} Months)
            </h2>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              Compares built-in presets alongside any scenarios you saved for {simulator.shortTitle}.
            </p>
          </div>
        </div>

        <DynamicComparisonChart data={chartData} currency={currency} format={primaryFormat} />
      </div>

      {/* Side-by-Side Comparison Table */}
      <div className="surface-card overflow-x-auto rounded-2xl p-5 sm:p-6">
        <h2 className="mb-4 text-base font-semibold" style={{ color: "var(--text-primary)" }}>
          Side-by-Side Metrics Breakdown
        </h2>
        <table className="w-full min-w-[640px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b text-xs uppercase tracking-wider" style={{ borderColor: "var(--border-subtle)", color: "var(--text-muted)" }}>
              <th className="py-3 pr-4">Scenario</th>
              <th className="py-3 px-4">Primary Outcome</th>
              {(comparedRows[0]?.result?.secondaryMetrics || []).slice(0, 3).map((m) => (
                <th key={m.id} className="py-3 px-4">{m.label}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y" style={{ borderColor: "var(--border-subtle)" }}>
            {comparedRows.map((row) => (
              <tr key={row.id}>
                <td className="py-3.5 pr-4">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold" style={{ color: "var(--text-primary)" }}>{row.name}</span>
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase"
                      style={{
                        backgroundColor: row.tag === "Saved" ? "var(--accent-secondary-soft)" : "var(--bg-subtle)",
                        color: row.tag === "Saved" ? "var(--accent-secondary)" : "var(--text-muted)",
                      }}
                    >
                      {row.tag}
                    </span>
                  </div>
                  <p className="text-xs" style={{ color: "var(--text-muted)" }}>{row.subtitle}</p>
                </td>
                <td className="py-3.5 px-4 font-bold tabular-nums" style={{ color: "var(--text-primary)" }}>
                  {formatMetricValue(
                    row.result.primaryOutcome.value,
                    row.result.primaryOutcome.format,
                    currency
                  )}
                </td>
                {row.result.secondaryMetrics.slice(0, 3).map((m) => (
                  <td key={m.id} className="py-3.5 px-4 tabular-nums" style={{ color: "var(--text-secondary)" }}>
                    {formatMetricValue(m.value, m.format, currency)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
