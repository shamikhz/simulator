"use client";

import { useState, useId } from "react";
import { HelpCircle } from "lucide-react";
import { resolveUnitLabel } from "@/utils/format";

export function SliderNumberInput({ field, value, currency, error, onChange }) {
  const inputId = useId();
  const sliderId = useId();
  const errorId = useId();
  const [showTip, setShowTip] = useState(false);

  const unitLabel = resolveUnitLabel(field.unit, currency);
  const numericForSlider =
    typeof value === "number" && Number.isFinite(value)
      ? Math.min(Math.max(value, field.min), field.max)
      : field.defaultValue;

  return (
    <div className="space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <label
            htmlFor={inputId}
            className="text-sm font-medium"
            style={{ color: "var(--text-primary)" }}
          >
            {field.label}
          </label>
          {field.tooltip && (
            <button
              type="button"
              onClick={() => setShowTip((s) => !s)}
              aria-expanded={showTip}
              aria-label={`Explain ${field.label}`}
              className="rounded p-0.5 transition-colors"
              style={{ color: "var(--text-muted)" }}
            >
              <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
        {unitLabel && (
          <span
            className="shrink-0 rounded px-1.5 py-0.5 text-xs font-medium tabular-nums"
            style={{
              backgroundColor: "var(--bg-subtle)",
              color: "var(--text-muted)",
            }}
          >
            {unitLabel}
          </span>
        )}
      </div>

      {showTip && field.tooltip && (
        <p
          className="rounded-lg border px-2.5 py-1.5 text-xs"
          style={{
            backgroundColor: "var(--bg-primary)",
            borderColor: "var(--border-subtle)",
            color: "var(--text-secondary)",
          }}
        >
          {field.tooltip}
        </p>
      )}

      <div className="flex items-center gap-3">
        <input
          id={sliderId}
          type="range"
          min={field.min}
          max={field.max}
          step={field.step || 1}
          value={numericForSlider}
          aria-label={`${field.label} slider`}
          onChange={(e) => onChange(field.key, Number(e.target.value))}
          className="h-7 w-full flex-1 rounded-lg bg-transparent py-2"
        />

        <div className="relative w-28 shrink-0 sm:w-32">
          <input
            id={inputId}
            type="number"
            min={field.min}
            max={field.max}
            step={field.type === "integer" ? 1 : "any"}
            value={value === undefined || value === null ? "" : value}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? errorId : undefined}
            onChange={(e) => {
              const raw = e.target.value;
              onChange(field.key, raw === "" ? "" : Number(raw));
            }}
            className="min-h-10 w-full rounded-lg border px-2.5 py-1.5 text-right text-sm font-medium tabular-nums"
            style={{
              backgroundColor: "var(--bg-primary)",
              borderColor: error ? "var(--negative)" : "var(--border-strong)",
              color: "var(--text-primary)",
            }}
          />
        </div>
      </div>

      {error && (
        <p id={errorId} role="alert" className="text-xs font-medium" style={{ color: "var(--negative)" }}>
          {error}
        </p>
      )}
    </div>
  );
}
