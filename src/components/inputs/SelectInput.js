"use client";

import { useId, useState } from "react";
import { HelpCircle } from "lucide-react";

export function SelectInput({ field, value, error, onChange }) {
  const selectId = useId();
  const errorId = useId();
  const [showTip, setShowTip] = useState(false);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <label
            htmlFor={selectId}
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
              className="rounded p-0.5"
              style={{ color: "var(--text-muted)" }}
            >
              <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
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

      <select
        id={selectId}
        value={value ?? field.defaultValue}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        onChange={(e) => onChange(field.key, e.target.value)}
        className="min-h-10 w-full rounded-lg border px-3 py-2 text-sm font-medium"
        style={{
          backgroundColor: "var(--bg-primary)",
          borderColor: error ? "var(--negative)" : "var(--border-strong)",
          color: "var(--text-primary)",
        }}
      >
        {(field.options || []).map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>

      {error && (
        <p id={errorId} role="alert" className="text-xs font-medium" style={{ color: "var(--negative)" }}>
          {error}
        </p>
      )}
    </div>
  );
}
