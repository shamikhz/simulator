import { TrendingUp, TrendingDown, AlertTriangle, Minus } from "lucide-react";
import { formatMetricValue } from "@/utils/format";

const SENTIMENT_META = {
  positive: {
    color: "var(--positive)",
    bg: "var(--positive-soft)",
    label: "Good",
    Icon: TrendingUp,
  },
  warning: {
    color: "var(--warning)",
    bg: "var(--warning-soft)",
    label: "Watch",
    Icon: AlertTriangle,
  },
  negative: {
    color: "var(--negative)",
    bg: "var(--negative-soft)",
    label: "Risk",
    Icon: TrendingDown,
  },
  neutral: {
    color: "var(--text-secondary)",
    bg: "var(--bg-subtle)",
    label: "Normal",
    Icon: Minus,
  },
};

export function MetricCard({ label, value, format, currency, sentiment = "neutral", hint }) {
  const meta = SENTIMENT_META[sentiment] || SENTIMENT_META.neutral;
  const Icon = meta.Icon;
  const formatted = formatMetricValue(value, format, currency);

  return (
    <div
      className="surface-elevated rounded-xl p-3.5"
      style={{ borderColor: "var(--border-subtle)" }}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium" style={{ color: "var(--text-muted)" }}>
          {label}
        </p>
        <span
          className="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium"
          style={{ backgroundColor: meta.bg, color: meta.color }}
        >
          <Icon className="h-3 w-3" aria-hidden="true" />
          <span>{meta.label}</span>
        </span>
      </div>
      <p
        className="mt-2 text-lg font-semibold tracking-tight tabular-nums sm:text-xl"
        style={{ color: "var(--text-primary)" }}
      >
        {formatted}
      </p>
      {hint && (
        <p className="mt-1 text-xs" style={{ color: "var(--text-muted)" }}>
          {hint}
        </p>
      )}
    </div>
  );
}
