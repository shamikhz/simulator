"use client";

import { useState, useMemo } from "react";
import { ChevronDown, ChevronUp, RotateCcw } from "lucide-react";
import { SliderNumberInput } from "@/components/inputs/SliderNumberInput";
import { SelectInput } from "@/components/inputs/SelectInput";

export function InputPanel({
  inputSchemas,
  rawInputs,
  errors,
  currency,
  onFieldChange,
  onReset,
}) {
  const groups = useMemo(() => {
    const map = new Map();
    for (const field of inputSchemas) {
      if (typeof field.visibleWhen === "function" && !field.visibleWhen(rawInputs)) {
        continue;
      }
      const groupName = field.group || "Parameters";
      if (!map.has(groupName)) map.set(groupName, []);
      map.get(groupName).push(field);
    }
    return Array.from(map.entries());
  }, [inputSchemas, rawInputs]);

  const [collapsed, setCollapsed] = useState({});

  const toggleGroup = (name) => {
    setCollapsed((prev) => ({ ...prev, [name]: !prev[name] }));
  };

  return (
    <section
      aria-labelledby="input-panel-heading"
      className="surface-card no-print rounded-2xl p-4 sm:p-5"
    >
      <div className="mb-4 flex items-center justify-between gap-2 border-b pb-3" style={{ borderColor: "var(--border-subtle)" }}>
        <div>
          <h2 id="input-panel-heading" className="text-base font-semibold" style={{ color: "var(--text-primary)" }}>
            Your Numbers
          </h2>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            Move sliders or type your own numbers
          </p>
        </div>

        <button
          type="button"
          onClick={onReset}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors"
          style={{
            borderColor: "var(--border-subtle)",
            backgroundColor: "var(--bg-subtle)",
            color: "var(--text-secondary)",
          }}
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset
        </button>
      </div>

      <div className="space-y-4">
        {groups.map(([groupName, fields]) => {
          const isCollapsed = Boolean(collapsed[groupName]);
          const hasGroupError = fields.some((f) => Boolean(errors[f.key]));

          return (
            <div
              key={groupName}
              className="rounded-xl border p-3.5"
              style={{
                borderColor: hasGroupError ? "var(--negative)" : "var(--border-subtle)",
                backgroundColor: "var(--bg-elevated)",
              }}
            >
              <button
                type="button"
                onClick={() => toggleGroup(groupName)}
                aria-expanded={!isCollapsed}
                className="flex w-full items-center justify-between text-left"
              >
                <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--accent-secondary)" }}>
                  {groupName}
                </span>
                {isCollapsed ? (
                  <ChevronDown className="h-4 w-4" style={{ color: "var(--text-muted)" }} aria-hidden="true" />
                ) : (
                  <ChevronUp className="h-4 w-4" style={{ color: "var(--text-muted)" }} aria-hidden="true" />
                )}
              </button>

              {!isCollapsed && (
                <div className="mt-3.5 space-y-4">
                  {fields.map((field) =>
                    field.type === "select" ? (
                      <SelectInput
                        key={field.key}
                        field={field}
                        value={rawInputs[field.key]}
                        error={errors[field.key]}
                        onChange={onFieldChange}
                      />
                    ) : (
                      <SliderNumberInput
                        key={field.key}
                        field={field}
                        value={rawInputs[field.key]}
                        currency={currency}
                        error={errors[field.key]}
                        onChange={onFieldChange}
                      />
                    )
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
