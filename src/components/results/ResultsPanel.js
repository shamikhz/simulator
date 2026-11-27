"use client";

import dynamic from "next/dynamic";
import { CheckCircle2, AlertTriangle, Scale, Info } from "lucide-react";
import { MetricCard } from "@/components/results/MetricCard";
import { formatMetricValue, formatEngineProse } from "@/utils/format";

const DynamicSimulationCharts = dynamic(
  () => import("@/components/charts/SimulationCharts").then((mod) => mod.SimulationCharts),
  {
    ssr: false,
    loading: () => (
      <div
        className="flex h-64 items-center justify-center rounded-2xl border text-sm"
        style={{
          borderColor: "var(--border-subtle)",
          backgroundColor: "var(--bg-elevated)",
          color: "var(--text-muted)",
        }}
      >
        Loading projection chart...
      </div>
    ),
  }
);

export function ResultsPanel({
  simulator,
  result,
  presetResults,
  currency,
  horizonMonths,
  hasValidationErrors,
}) {
  const { primaryOutcome, secondaryMetrics, comparisonOptions, timeline, chartConfig, outcomes, formulaBreakdown } =
    result;

  const sentimentColor =
    primaryOutcome.sentiment === "positive"
      ? "var(--positive)"
      : primaryOutcome.sentiment === "negative"
        ? "var(--negative)"
        : primaryOutcome.sentiment === "warning"
          ? "var(--warning)"
          : "var(--accent-secondary)";

  const sentimentLabel =
    primaryOutcome.sentiment === "positive"
      ? "Looks Good"
      : primaryOutcome.sentiment === "negative"
        ? "Watch Out"
        : primaryOutcome.sentiment === "warning"
          ? "Close Call"
          : "Starting Point";

  return (
    <section aria-labelledby="results-panel-heading" className="space-y-5">
      {hasValidationErrors && (
        <div
          role="alert"
          className="rounded-xl border px-4 py-3 text-sm"
          style={{
            borderColor: "var(--negative)",
            backgroundColor: "var(--negative-soft)",
            color: "var(--text-primary)",
          }}
        >
          Fix the highlighted input validation error(s) to recalculate live results. Showing the last valid baseline below.
        </div>
      )}

      {/* Main Outcome Hero Card */}
      <div className="surface-card print-break-inside-avoid rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="results-panel-heading" className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
            {primaryOutcome.label}
          </h2>
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold"
            style={{
              backgroundColor: "var(--bg-subtle)",
              color: sentimentColor,
              border: "1px solid var(--border-subtle)",
            }}
          >
            <Info className="h-3.5 w-3.5" aria-hidden="true" />
            {sentimentLabel} · {horizonMonths}m
          </span>
        </div>

        <p
          className="mt-3 text-3xl font-bold tracking-tight tabular-nums sm:text-4xl"
          style={{ color: sentimentColor }}
        >
          {formatMetricValue(primaryOutcome.value, primaryOutcome.format, currency)}
        </p>

        <p className="mt-2 text-sm" style={{ color: "var(--text-secondary)" }}>
          {formatEngineProse(primaryOutcome.sublabel, currency)}
        </p>

        <p className="mt-3 text-xs" style={{ color: "var(--text-muted)" }}>
          This is a learning tool based on the numbers you entered, not a guaranteed future result.
        </p>
      </div>

      {/* Secondary Metrics Grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {secondaryMetrics.map((metric) => (
          <MetricCard
            key={metric.id}
            label={metric.label}
            value={metric.value}
            format={metric.format}
            currency={currency}
            sentiment={metric.sentiment}
            hint={metric.hint}
          />
        ))}
      </div>

      {/* Recharts Timeline & Bar Summary */}
      <DynamicSimulationCharts
        timeline={timeline}
        chartConfig={chartConfig}
        currency={currency}
      />

      {/* Option A vs Option B & 3-Preset Comparison */}
      <div className="surface-elevated print-break-inside-avoid rounded-2xl p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <Scale className="h-4 w-4" style={{ color: "var(--accent-secondary)" }} aria-hidden="true" />
          <h3 className="text-sm font-semibold sm:text-base" style={{ color: "var(--text-primary)" }}>
            Compare Options
          </h3>
        </div>

        {comparisonOptions && (
          <div
            className="mt-3 rounded-xl border p-3.5"
            style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-primary)" }}
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <p className="text-xs" style={{ color: "var(--text-muted)" }}>{comparisonOptions.optionAName}</p>
                <p className="mt-0.5 text-base font-semibold tabular-nums" style={{ color: "var(--text-primary)" }}>
                  {formatMetricValue(comparisonOptions.optionAValue, comparisonOptions.format, currency)}
                </p>
              </div>
              <div>
                <p className="text-xs" style={{ color: "var(--text-muted)" }}>{comparisonOptions.optionBName}</p>
                <p className="mt-0.5 text-base font-semibold tabular-nums" style={{ color: "var(--text-primary)" }}>
                  {formatMetricValue(comparisonOptions.optionBValue, comparisonOptions.format, currency)}
                </p>
              </div>
              <div>
                <p className="text-xs" style={{ color: "var(--text-muted)" }}>Net Spread</p>
                <p
                  className="mt-0.5 text-base font-semibold tabular-nums"
                  style={{ color: comparisonOptions.delta >= 0 ? "var(--positive)" : "var(--negative)" }}
                >
                  {formatMetricValue(comparisonOptions.delta, "signedCurrency", currency)}
                </p>
              </div>
            </div>
            <p className="mt-2.5 text-xs" style={{ color: "var(--text-secondary)" }}>
              {formatEngineProse(comparisonOptions.summary, currency)}
            </p>
          </div>
        )}

        {/* Conservative / Moderate / Optimistic Benchmark Strip */}
        <div className="mt-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
            Quick Scenarios ({horizonMonths} Months)
          </p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {["conservative", "moderate", "optimistic"].map((key) => {
              const item = presetResults?.[key];
              if (!item) return null;
              const pOut = item.result.primaryOutcome;
              return (
                <div
                  key={key}
                  className="rounded-xl border p-3"
                  style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-primary)" }}
                >
                  <p className="text-xs font-semibold" style={{ color: "var(--accent-primary)" }}>
                    {item.label}
                  </p>
                  <p className="mt-1 text-base font-bold tabular-nums" style={{ color: "var(--text-primary)" }}>
                    {formatMetricValue(pOut.value, pOut.format, currency)}
                  </p>
                  <p className="mt-1 text-[11px]" style={{ color: "var(--text-muted)" }}>
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Positive and Negative Outcomes */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="surface-elevated print-break-inside-avoid rounded-2xl p-4">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" style={{ color: "var(--positive)" }} aria-hidden="true" />
            <h3 className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
              Good News &amp; Upside
            </h3>
          </div>
          <ul className="mt-3 space-y-2 text-xs sm:text-sm" style={{ color: "var(--text-secondary)" }}>
            {(outcomes?.positive || []).map((text, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span aria-hidden="true" style={{ color: "var(--positive)" }}>+</span>
                <span>{formatEngineProse(text, currency)}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="surface-elevated print-break-inside-avoid rounded-2xl p-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" style={{ color: "var(--warning)" }} aria-hidden="true" />
            <h3 className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
              Things to Watch Out For
            </h3>
          </div>
          <ul className="mt-3 space-y-2 text-xs sm:text-sm" style={{ color: "var(--text-secondary)" }}>
            {(outcomes?.negative || []).map((text, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span aria-hidden="true" style={{ color: "var(--warning)" }}>!</span>
                <span>{formatEngineProse(text, currency)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Formula Breakdown & Active Assumptions */}
      {formulaBreakdown && formulaBreakdown.length > 0 && (
        <div className="surface-elevated print-break-inside-avoid rounded-2xl p-4 sm:p-5">
          <h3 className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
            Step-by-Step Numbers
          </h3>
          <dl className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {formulaBreakdown.map((item) => (
              <div
                key={item.label}
                className="rounded-xl border p-3"
                style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-primary)" }}
              >
                <dt className="text-xs" style={{ color: "var(--text-muted)" }}>{item.label}</dt>
                <dd className="mt-1 text-sm font-semibold tabular-nums" style={{ color: "var(--text-primary)" }}>
                  {formatMetricValue(item.value, item.format, currency)}
                </dd>
              </div>
            ))}
          </dl>
          <div className="mt-3 flex flex-wrap gap-2">
            {simulator.assumptions.map((a) => (
              <span
                key={a.title}
                className="rounded-lg border px-2.5 py-1 text-xs"
                style={{
                  borderColor: "var(--border-subtle)",
                  backgroundColor: "var(--bg-primary)",
                  color: "var(--text-secondary)",
                }}
              >
                <strong style={{ color: "var(--text-primary)" }}>{a.title}:</strong> {a.detail}
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
