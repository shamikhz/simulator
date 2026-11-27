import { Lightbulb, ShieldAlert, GitBranch, SlidersHorizontal, Sparkles } from "lucide-react";
import { formatMetricValue, formatEngineProse } from "@/utils/format";

export function InsightsPanel({ result, baselineResult, presetKey, currency }) {
  const { insights, primaryOutcome } = result;
  const baselineVal = baselineResult?.primaryOutcome?.value ?? 0;
  const currentVal = primaryOutcome?.value ?? 0;
  const deltaVsModerate = currentVal - baselineVal;

  return (
    <aside
      aria-labelledby="insights-panel-heading"
      className="surface-card print-break-inside-avoid rounded-2xl p-4 sm:p-5"
    >
      <div className="mb-4 flex items-center gap-2 border-b pb-3" style={{ borderColor: "var(--border-subtle)" }}>
        <Lightbulb className="h-4 w-4" style={{ color: "var(--accent-secondary)" }} aria-hidden="true" />
        <h2 id="insights-panel-heading" className="text-base font-semibold" style={{ color: "var(--text-primary)" }}>
          What This Means
        </h2>
      </div>

      <div className="space-y-4">
        <div
          className="rounded-xl border p-3.5"
          style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-elevated)" }}
        >
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--accent-primary)" }}>
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>What Changed?</span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed sm:text-sm" style={{ color: "var(--text-secondary)" }}>
            {formatEngineProse(insights?.whatChanged, currency)}
          </p>
          {presetKey !== "moderate" && Math.abs(deltaVsModerate) > 0.01 && (
            <p className="mt-2 text-xs font-medium tabular-nums" style={{ color: deltaVsModerate >= 0 ? "var(--positive)" : "var(--warning)" }}>
              vs. Moderate baseline:{" "}
              {formatMetricValue(deltaVsModerate, primaryOutcome.format === "months" || primaryOutcome.format === "integer" || primaryOutcome.format === "percent" ? primaryOutcome.format : "signedCurrency", currency)}
            </p>
          )}
        </div>

        <div
          className="rounded-xl border p-3.5"
          style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-elevated)" }}
        >
          <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--accent-secondary)" }}>
            Why Did the Result Change?
          </p>
          <p className="mt-1.5 text-xs leading-relaxed sm:text-sm" style={{ color: "var(--text-secondary)" }}>
            {formatEngineProse(insights?.whyChanged, currency)}
          </p>
        </div>

        <div
          className="rounded-xl border p-3.5"
          style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-elevated)" }}
        >
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--negative)" }}>
            <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Biggest Risk</span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed sm:text-sm" style={{ color: "var(--text-secondary)" }}>
            {formatEngineProse(insights?.biggestRisk, currency)}
          </p>
        </div>

        <div
          className="rounded-xl border p-3.5"
          style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-elevated)" }}
        >
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--warning)" }}>
            <GitBranch className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Main Trade-Off</span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed sm:text-sm" style={{ color: "var(--text-secondary)" }}>
            {formatEngineProse(insights?.mainTradeoff, currency)}
          </p>
        </div>

        <div
          className="rounded-xl border p-3.5"
          style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-elevated)" }}
        >
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--text-primary)" }}>
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Numbers That Matter Most</span>
          </div>
          <ul className="mt-2 space-y-1.5 text-xs" style={{ color: "var(--text-secondary)" }}>
            {(insights?.sensitiveAssumptions || []).map((item) => (
              <li key={item} className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: "var(--accent-primary)" }} aria-hidden="true" />
                <span>{formatEngineProse(item, currency)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </aside>
  );
}
