"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getSimulatorById } from "@/data/simulators";
import { getDefaultInputs } from "@/lib/validation";
import { useAppPreferences } from "@/components/layout/ThemeProvider";
import { formatMetricValue } from "@/utils/format";

export function ExampleComparisonPreview() {
  const { currency } = useAppPreferences();
  const sim = getSimulatorById("job-vs-freelancing");

  const scenarios = useMemo(() => {
    if (!sim) return [];
    const defaults = getDefaultInputs(sim.inputs);
    return ["conservative", "moderate", "optimistic"].map((key) => {
      const preset = sim.presets[key];
      const merged = { ...defaults, ...preset.overrides };
      const res = sim.calculate(merged, { horizonMonths: 12 });
      return {
        key,
        label: preset.label,
        description: preset.description,
        netDelta: res.primaryOutcome.value,
        freelanceTotal: res.comparisonOptions.optionBValue,
        salariedTotal: res.comparisonOptions.optionAValue,
        breakEvenRate: res.secondaryMetrics.find((m) => m.id === "breakeven_rate")?.value ?? 0,
      };
    });
  }, [sim]);

  if (!sim) return null;

  return (
    <div className="surface-card rounded-2xl p-5 sm:p-6">
      <div className="flex flex-col justify-between gap-3 border-b pb-4 sm:flex-row sm:items-center" style={{ borderColor: "var(--border-subtle)" }}>
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--accent-secondary)" }}>
            Real Example · Over 12 Months
          </span>
          <h3 className="mt-1 text-lg font-semibold" style={{ color: "var(--text-primary)" }}>
            Job vs. Freelancing: Cautious vs. Balanced vs. Best-Case
          </h3>
        </div>
        <Link
          href="/career/job-vs-freelancing"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
          style={{ backgroundColor: "var(--accent-primary)" }}
        >
          Try With Your Numbers
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
        {scenarios.map((sc) => {
          const isPos = sc.netDelta >= 0;
          return (
            <div
              key={sc.key}
              className="rounded-xl border p-4"
              style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-primary)" }}
            >
              <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--accent-primary)" }}>
                {sc.label}
              </p>
              <p className="mt-1 text-xs" style={{ color: "var(--text-muted)" }}>
                {sc.description}
              </p>
              <p
                className="mt-3 text-xl font-bold tabular-nums"
                style={{ color: isPos ? "var(--positive)" : "var(--negative)" }}
              >
                {formatMetricValue(sc.netDelta, "signedCurrency", currency)}
              </p>
              <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                12m Net Advantage (Freelance vs. Job)
              </p>
              <dl className="mt-3 space-y-1 border-t pt-2.5 text-xs tabular-nums" style={{ borderColor: "var(--border-subtle)" }}>
                <div className="flex justify-between">
                  <dt style={{ color: "var(--text-muted)" }}>Salaried Total:</dt>
                  <dd style={{ color: "var(--text-secondary)" }}>
                    {formatMetricValue(sc.salariedTotal, "currency", currency)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt style={{ color: "var(--text-muted)" }}>Freelance Net:</dt>
                  <dd style={{ color: "var(--text-primary)" }}>
                    {formatMetricValue(sc.freelanceTotal, "currency", currency)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt style={{ color: "var(--text-muted)" }}>Break-Even Rate:</dt>
                  <dd style={{ color: "var(--accent-secondary)" }}>
                    {formatMetricValue(sc.breakEvenRate, "currency", currency)}/hr
                  </dd>
                </div>
              </dl>
            </div>
          );
        })}
      </div>
    </div>
  );
}
