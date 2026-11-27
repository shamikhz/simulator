"use client";

import { CheckCircle2, AlertCircle, X } from "lucide-react";

export function Toast({ message, tone = "success", onDismiss }) {
  if (!message) return null;

  const isError = tone === "error";
  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print fixed bottom-4 right-4 z-50 flex max-w-sm items-center gap-3 rounded-xl border px-4 py-3 shadow-lg"
      style={{
        backgroundColor: "var(--bg-elevated)",
        borderColor: isError ? "var(--negative)" : "var(--positive)",
        color: "var(--text-primary)",
      }}
    >
      {isError ? (
        <AlertCircle className="h-5 w-5 shrink-0" style={{ color: "var(--negative)" }} aria-hidden="true" />
      ) : (
        <CheckCircle2 className="h-5 w-5 shrink-0" style={{ color: "var(--positive)" }} aria-hidden="true" />
      )}
      <p className="text-sm">{message}</p>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="ml-auto rounded p-1"
        style={{ color: "var(--text-muted)" }}
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
