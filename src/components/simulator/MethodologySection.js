"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, BookOpen, AlertCircle, Calculator } from "lucide-react";

export function MethodologySection({ simulator }) {
  const [openFaq, setOpenFaq] = useState(0);

  return (
    <section
      aria-labelledby="methodology-heading"
      className="mt-10 space-y-6 border-t pt-8"
      style={{ borderColor: "var(--border-subtle)" }}
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="surface-card rounded-2xl p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <Calculator className="h-5 w-5" style={{ color: "var(--accent-primary)" }} aria-hidden="true" />
            <h2 id="methodology-heading" className="text-lg font-semibold" style={{ color: "var(--text-primary)" }}>
              How the Math Works
            </h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
            {simulator.methodology.summary}
          </p>

          <div className="mt-4 space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
              Core Formulas
            </h3>
            <ul className="space-y-1.5 font-mono text-xs" style={{ color: "var(--accent-secondary)" }}>
              {simulator.methodology.formulaNotes.map((f) => (
                <li
                  key={f}
                  className="rounded-lg border px-3 py-2"
                  style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-primary)" }}
                >
                  {f}
                </li>
              ))}
            </ul>
          </div>

          <p className="mt-4 text-xs" style={{ color: "var(--text-muted)" }}>
            <strong style={{ color: "var(--text-primary)" }}>Face Value vs. Today&apos;s Money:</strong>{" "}
            {simulator.methodology.nominalVsRealNote}
          </p>
        </div>

        <div className="surface-card rounded-2xl p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5" style={{ color: "var(--accent-secondary)" }} aria-hidden="true" />
            <h2 className="text-lg font-semibold" style={{ color: "var(--text-primary)" }}>
              When to Use &amp; Key Trade-Offs
            </h2>
          </div>
          <p className="mt-3 text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
            <strong style={{ color: "var(--text-primary)" }}>What it models:</strong>{" "}
            {simulator.educationalGuide.whatItCalculates}
          </p>
          <p className="mt-2 text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
            <strong style={{ color: "var(--text-primary)" }}>Best used when:</strong>{" "}
            {simulator.educationalGuide.whenToUse}
          </p>

          <h3 className="mt-4 text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
            What Is Not Included
          </h3>
          <ul className="mt-2 space-y-1.5 text-xs sm:text-sm" style={{ color: "var(--text-secondary)" }}>
            {simulator.excludedCosts.map((c) => (
              <li key={c} className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: "var(--warning)" }} aria-hidden="true" />
                <span>{c}</span>
              </li>
            ))}
            {simulator.limitations.map((l) => (
              <li key={l} className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: "var(--text-muted)" }} aria-hidden="true" />
                <span>{l}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Risk Factors */}
      {simulator.riskFactors?.length > 0 && (
        <div className="surface-card rounded-2xl p-5 sm:p-6">
          <h3 className="text-base font-semibold" style={{ color: "var(--text-primary)" }}>
            Key Risk Factors to Watch
          </h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {simulator.riskFactors.map((rf) => (
              <div
                key={rf.title}
                className="rounded-xl border p-3.5"
                style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-elevated)" }}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>{rf.title}</p>
                  <span
                    className="rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase"
                    style={{
                      backgroundColor: rf.severity === "high" ? "var(--negative-soft)" : "var(--warning-soft)",
                      color: rf.severity === "high" ? "var(--negative)" : "var(--warning)",
                    }}
                  >
                    {rf.severity} risk
                  </span>
                </div>
                <p className="mt-1.5 text-xs sm:text-sm" style={{ color: "var(--text-secondary)" }}>
                  {rf.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* FAQs */}
      {simulator.educationalGuide?.faqs?.length > 0 && (
        <div className="surface-card rounded-2xl p-5 sm:p-6">
          <h3 className="text-base font-semibold" style={{ color: "var(--text-primary)" }}>
            Frequently Asked Questions
          </h3>
          <div className="mt-3 divide-y" style={{ borderColor: "var(--border-subtle)" }}>
            {simulator.educationalGuide.faqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={faq.q} className="py-3 first:pt-0 last:pb-0">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="flex w-full items-center justify-between gap-3 text-left text-sm font-medium"
                    style={{ color: "var(--text-primary)" }}
                  >
                    <span>{faq.q}</span>
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
                    )}
                  </button>
                  {isOpen && (
                    <p className="mt-2 text-xs leading-relaxed sm:text-sm" style={{ color: "var(--text-secondary)" }}>
                      {faq.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
