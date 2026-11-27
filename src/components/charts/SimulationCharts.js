"use client";

import { useState, useId } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { formatCurrency, formatMetricValue } from "@/utils/format";

function resolveSeriesColor(colorToken) {
  if (colorToken === "secondary") return "var(--accent-secondary)";
  if (colorToken === "positive") return "var(--positive)";
  if (colorToken === "warning") return "var(--warning)";
  return "var(--accent-primary)";
}

export function SimulationCharts({ timeline, chartConfig, currency }) {
  const [chartTab, setChartTab] = useState("timeline");
  const descId = useId();

  if (!chartConfig || !Array.isArray(timeline) || timeline.length === 0) {
    return null;
  }

  const series = chartConfig.series || [];
  const barData = chartConfig.barData || [];

  const renderTooltipContent = ({ active, payload, label }) => {
    if (!active || !payload || payload.length === 0) return null;
    return (
      <div
        className="rounded-xl border px-3 py-2 text-xs shadow-lg"
        style={{
          backgroundColor: "var(--bg-secondary)",
          borderColor: "var(--border-strong)",
          color: "var(--text-primary)",
        }}
      >
        <p className="mb-1 font-semibold">{label}</p>
        {payload.map((entry) => (
          <div key={entry.dataKey || entry.name} className="flex items-center justify-between gap-4 tabular-nums">
            <span style={{ color: "var(--text-secondary)" }}>{entry.name}:</span>
            <span className="font-semibold">
              {formatMetricValue(Number(entry.value), "currency", currency)}
            </span>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="surface-elevated print-break-inside-avoid rounded-2xl p-4 sm:p-5">
      <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <h3 className="text-sm font-semibold sm:text-base" style={{ color: "var(--text-primary)" }}>
            {chartConfig.title}
          </h3>
          <p id={descId} className="mt-0.5 text-xs" style={{ color: "var(--text-muted)" }}>
            {chartConfig.description}
          </p>
        </div>

        {barData.length > 0 && (
          <div
            role="tablist"
            aria-label="Chart view"
            className="no-print inline-flex shrink-0 rounded-lg border p-0.5"
            style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-primary)" }}
          >
            <button
              type="button"
              role="tab"
              aria-selected={chartTab === "timeline"}
              onClick={() => setChartTab("timeline")}
              className="rounded-md px-2.5 py-1 text-xs font-medium"
              style={{
                backgroundColor: chartTab === "timeline" ? "var(--accent-primary-soft)" : "transparent",
                color: chartTab === "timeline" ? "var(--text-primary)" : "var(--text-muted)",
              }}
            >
              Timeline
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={chartTab === "comparison"}
              onClick={() => setChartTab("comparison")}
              className="rounded-md px-2.5 py-1 text-xs font-medium"
              style={{
                backgroundColor: chartTab === "comparison" ? "var(--accent-primary-soft)" : "transparent",
                color: chartTab === "comparison" ? "var(--text-primary)" : "var(--text-muted)",
              }}
            >
              Bar Summary
            </button>
          </div>
        )}
      </div>

      <div className="h-64 w-full sm:h-72" role="img" aria-describedby={descId}>
        <ResponsiveContainer width="100%" height="100%">
          {chartTab === "comparison" && barData.length > 0 ? (
            <BarChart data={barData} margin={{ top: 8, right: 12, left: 4, bottom: 8 }}>
              <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="name"
                stroke="var(--chart-axis)"
                tick={{ fill: "var(--chart-axis)", fontSize: 12 }}
              />
              <YAxis
                stroke="var(--chart-axis)"
                tick={{ fill: "var(--chart-axis)", fontSize: 11 }}
                tickFormatter={(v) => formatCurrency(v, currency, { compact: true })}
                width={64}
              />
              <Tooltip content={renderTooltipContent} />
              <Bar dataKey="value" name="Amount" fill="var(--accent-primary)" radius={[6, 6, 0, 0]} />
            </BarChart>
          ) : chartConfig.type === "area" ? (
            <AreaChart data={timeline} margin={{ top: 8, right: 12, left: 4, bottom: 8 }}>
              <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" />
              <XAxis
                dataKey="label"
                stroke="var(--chart-axis)"
                tick={{ fill: "var(--chart-axis)", fontSize: 11 }}
                interval="preserveStartEnd"
              />
              <YAxis
                stroke="var(--chart-axis)"
                tick={{ fill: "var(--chart-axis)", fontSize: 11 }}
                tickFormatter={(v) => formatCurrency(v, currency, { compact: true })}
                width={64}
              />
              <Tooltip content={renderTooltipContent} />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              {series.map((s) => {
                const stroke = resolveSeriesColor(s.colorToken);
                return (
                  <Area
                    key={s.key}
                    type="monotone"
                    dataKey={s.key}
                    name={s.label}
                    stroke={stroke}
                    fill={stroke}
                    fillOpacity={0.14}
                    strokeWidth={2.2}
                    dot={false}
                    isAnimationActive={false}
                  />
                );
              })}
            </AreaChart>
          ) : (
            <LineChart data={timeline} margin={{ top: 8, right: 12, left: 4, bottom: 8 }}>
              <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" />
              <XAxis
                dataKey="label"
                stroke="var(--chart-axis)"
                tick={{ fill: "var(--chart-axis)", fontSize: 11 }}
                interval="preserveStartEnd"
              />
              <YAxis
                stroke="var(--chart-axis)"
                tick={{ fill: "var(--chart-axis)", fontSize: 11 }}
                tickFormatter={(v) => formatCurrency(v, currency, { compact: true })}
                width={64}
              />
              <Tooltip content={renderTooltipContent} />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              {series.map((s) => (
                <Line
                  key={s.key}
                  type="monotone"
                  dataKey={s.key}
                  name={s.label}
                  stroke={resolveSeriesColor(s.colorToken)}
                  strokeWidth={2.4}
                  dot={false}
                  isAnimationActive={false}
                />
              ))}
            </LineChart>
          )}
        </ResponsiveContainer>
      </div>

      {/* Screen-reader accessible summary table */}
      <div className="sr-only">
        <table>
          <caption>{chartConfig.title}</caption>
          <thead>
            <tr>
              <th>Month</th>
              {series.map((s) => (
                <th key={s.key}>{s.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {timeline.filter((_, idx) => idx === 0 || idx === timeline.length - 1 || (idx + 1) % 3 === 0).map((row) => (
              <tr key={row.month}>
                <td>{row.label}</td>
                {series.map((s) => (
                  <td key={s.key}>{formatMetricValue(row[s.key], s.format || "currency", currency)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
