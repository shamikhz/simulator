"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import { Copy, Trash2, Download, Upload, ArrowUpRight, Bookmark, Clock, Pencil, Check, X } from "lucide-react";
import { useSavedScenarios } from "@/hooks/useSavedScenarios";
import { useAppPreferences } from "@/components/layout/ThemeProvider";
import { getSimulatorById, getSimulatorUrl } from "@/data/simulators";
import { formatMetricValue } from "@/utils/format";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { Toast } from "@/components/shared/Toast";

export function SavedScenariosManager() {
  const { currency } = useAppPreferences();
  const {
    scenarios,
    recentIds,
    hydrated,
    storageWarning,
    saveScenario,
    duplicateScenario,
    deleteScenario,
    clearAll,
    exportJson,
    importJson,
  } = useSavedScenarios();

  const [pendingDelete, setPendingDelete] = useState(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState("");
  const [toast, setToast] = useState(null);
  const fileInputRef = useRef(null);

  const commitRename = (sc) => {
    const trimmed = editingName.trim();
    if (!trimmed) {
      setToast({ tone: "error", message: "Scenario name cannot be empty." });
      return;
    }
    const res = saveScenario({ ...sc, name: trimmed });
    if (res.ok) {
      setEditingId(null);
      setEditingName("");
      setToast({ tone: "success", message: `Renamed scenario to "${res.record.name}".` });
    } else {
      setToast({ tone: "error", message: res.error || "Could not rename scenario." });
    }
  };

  const handleExport = () => {
    const payload = exportJson();
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `what-if-lab-scenarios-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setToast({ tone: "success", message: "Exported saved scenarios JSON." });
  };

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = importJson(text);
      if (res.ok) {
        setToast({ tone: "success", message: `Imported ${res.importedCount} scenario(s).` });
      } else {
        setToast({ tone: "error", message: res.error || "Import failed." });
      }
    } catch {
      setToast({ tone: "error", message: "Unable to read the selected file." });
    } finally {
      e.target.value = "";
    }
  };

  const recentSimulators = recentIds.map((id) => getSimulatorById(id)).filter(Boolean);

  return (
    <div className="space-y-8">
      {storageWarning && (
        <div
          role="alert"
          className="rounded-xl border px-4 py-3 text-sm"
          style={{
            borderColor: "var(--warning)",
            backgroundColor: "var(--warning-soft)",
            color: "var(--text-primary)",
          }}
        >
          {storageWarning}
        </div>
      )}

      {/* Storage Controls */}
      <div className="surface-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4 sm:p-5">
        <div>
          <p className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
            Saved on Your Device ({scenarios.length} saved)
          </p>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            All plans stay private in your browser. Download backups or load a saved file anytime.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            disabled={scenarios.length === 0}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold disabled:opacity-50"
            style={{
              borderColor: "var(--border-strong)",
              backgroundColor: "var(--bg-primary)",
              color: "var(--text-primary)",
            }}
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export JSON
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="sr-only"
            aria-label="Import scenarios JSON file"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold"
            style={{
              borderColor: "var(--border-strong)",
              backgroundColor: "var(--bg-primary)",
              color: "var(--text-primary)",
            }}
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            Import JSON
          </button>

          {scenarios.length > 0 && (
            <button
              type="button"
              onClick={() => setConfirmClearAll(true)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold"
              style={{
                borderColor: "var(--negative)",
                color: "var(--negative)",
                backgroundColor: "var(--negative-soft)",
              }}
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Clear All
            </button>
          )}
        </div>
      </div>

      {/* Saved Scenarios List */}
      {!hydrated ? (
        <div className="surface-card rounded-2xl p-8 text-sm" style={{ color: "var(--text-muted)" }}>
          Loading saved scenarios...
        </div>
      ) : scenarios.length === 0 ? (
        <div className="surface-card rounded-2xl p-10 text-center">
          <div
            className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl"
            style={{ backgroundColor: "var(--accent-primary-soft)", color: "var(--accent-primary)" }}
          >
            <Bookmark className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-lg font-semibold" style={{ color: "var(--text-primary)" }}>
            No saved scenarios yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm" style={{ color: "var(--text-secondary)" }}>
            Open any Career, Money, or Business simulator, adjust your numbers, and click &ldquo;Save Scenario&rdquo; to store snapshots here.
          </p>
          <Link
            href="/explore"
            className="mt-5 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white"
            style={{ backgroundColor: "var(--accent-primary)" }}
          >
            Explore Simulators
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {scenarios.map((sc) => {
            const sim = getSimulatorById(sc.simulatorId);
            const targetUrl = sim
              ? `${getSimulatorUrl(sim)}?scenario=${encodeURIComponent(sc.id)}`
              : `/${sc.category}/${sc.slug}?scenario=${encodeURIComponent(sc.id)}`;

            return (
              <article key={sc.id} className="surface-card flex flex-col justify-between rounded-2xl p-5">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase"
                      style={{
                        backgroundColor: "var(--accent-primary-soft)",
                        color: "var(--accent-primary)",
                      }}
                    >
                      {sc.category} · {sc.horizonMonths}m
                    </span>
                    <span className="text-xs tabular-nums" style={{ color: "var(--text-muted)" }}>
                      {sc.updatedAt?.slice(0, 10)}
                    </span>
                  </div>

                  {editingId === sc.id ? (
                    <div className="mt-3 flex items-center gap-2">
                      <label htmlFor={`rename-${sc.id}`} className="sr-only">
                        Rename scenario
                      </label>
                      <input
                        id={`rename-${sc.id}`}
                        type="text"
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") commitRename(sc);
                          if (e.key === "Escape") setEditingId(null);
                        }}
                        maxLength={90}
                        className="min-h-9 flex-1 rounded-lg border px-2.5 py-1 text-sm font-semibold"
                        style={{
                          backgroundColor: "var(--bg-primary)",
                          borderColor: "var(--accent-primary)",
                          color: "var(--text-primary)",
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => commitRename(sc)}
                        aria-label="Save scenario name"
                        className="inline-flex min-h-9 items-center justify-center rounded-lg px-2.5 text-white"
                        style={{ backgroundColor: "var(--accent-primary)" }}
                      >
                        <Check className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        aria-label="Cancel rename"
                        className="inline-flex min-h-9 items-center justify-center rounded-lg border px-2.5"
                        style={{ borderColor: "var(--border-subtle)", color: "var(--text-muted)" }}
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  ) : (
                    <div className="mt-3 flex items-start justify-between gap-2">
                      <h2 className="text-lg font-semibold" style={{ color: "var(--text-primary)" }}>
                        {sc.name}
                      </h2>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(sc.id);
                          setEditingName(sc.name);
                        }}
                        aria-label={`Rename ${sc.name}`}
                        className="rounded-lg p-1.5"
                        style={{ color: "var(--text-muted)" }}
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                  <p className="mt-0.5 text-xs" style={{ color: "var(--text-muted)" }}>
                    {sim?.title || sc.slug}
                  </p>

                  {sc.summaryMetric && (
                    <div
                      className="mt-3 rounded-xl border px-3.5 py-2.5"
                      style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-primary)" }}
                    >
                      <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                        {sc.summaryMetric.label}
                      </p>
                      <p className="text-lg font-bold tabular-nums" style={{ color: "var(--text-primary)" }}>
                        {formatMetricValue(
                          sc.summaryMetric.value,
                          sc.summaryMetric.format,
                          sc.currency || currency
                        )}
                      </p>
                    </div>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3.5" style={{ borderColor: "var(--border-subtle)" }}>
                  <Link
                    href={targetUrl}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white"
                    style={{ backgroundColor: "var(--accent-primary)" }}
                  >
                    Reopen
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const res = duplicateScenario(sc.id);
                        if (res.ok) setToast({ tone: "success", message: `Duplicated "${sc.name}".` });
                      }}
                      className="inline-flex min-h-9 items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium"
                      style={{
                        borderColor: "var(--border-subtle)",
                        color: "var(--text-secondary)",
                      }}
                    >
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      Duplicate
                    </button>

                    <button
                      type="button"
                      onClick={() => setPendingDelete(sc)}
                      aria-label={`Delete ${sc.name}`}
                      className="inline-flex min-h-9 items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium"
                      style={{
                        borderColor: "var(--border-subtle)",
                        color: "var(--negative)",
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Recently Used Simulators */}
      {recentSimulators.length > 0 && (
        <section aria-labelledby="recent-sims-heading" className="border-t pt-6" style={{ borderColor: "var(--border-subtle)" }}>
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4" style={{ color: "var(--accent-secondary)" }} aria-hidden="true" />
            <h2 id="recent-sims-heading" className="text-base font-semibold" style={{ color: "var(--text-primary)" }}>
              Recently Used Simulators
            </h2>
          </div>
          <div className="mt-3 flex flex-wrap gap-2.5">
            {recentSimulators.map((sim) => (
              <Link
                key={sim.id}
                href={getSimulatorUrl(sim)}
                className="surface-elevated rounded-xl px-3.5 py-2 text-xs font-medium"
                style={{ color: "var(--text-primary)" }}
              >
                {sim.shortTitle}
              </Link>
            ))}
          </div>
        </section>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete Saved Scenario?"
        description={`Are you sure you want to permanently delete "${pendingDelete?.name}" from browser storage?`}
        confirmLabel="Delete Scenario"
        destructive
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) {
            deleteScenario(pendingDelete.id);
            setToast({ tone: "success", message: `Deleted "${pendingDelete.name}".` });
          }
          setPendingDelete(null);
        }}
      />

      <ConfirmDialog
        open={confirmClearAll}
        title="Clear All Saved Scenarios?"
        description="This permanently removes all saved scenarios from this browser. Export a JSON backup first if you want to keep them."
        confirmLabel="Clear Everything"
        destructive
        onCancel={() => setConfirmClearAll(false)}
        onConfirm={() => {
          clearAll();
          setConfirmClearAll(false);
          setToast({ tone: "success", message: "Cleared all saved scenarios." });
        }}
      />

      <Toast
        message={toast?.message}
        tone={toast?.tone}
        onDismiss={() => setToast(null)}
      />
    </div>
  );
}
