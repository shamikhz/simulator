"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { Search, ArrowRight } from "lucide-react";
import { ALL_SIMULATORS, getSimulatorUrl } from "@/data/simulators";

const QUICK_PROMPTS = [
  { label: "Job vs Freelancing", href: "/career/job-vs-freelancing" },
  { label: "Rent vs Buy", href: "/money/rent-vs-buy" },
  { label: "Debt Repayment", href: "/money/debt-repayment-strategy" },
  { label: "Start a Business", href: "/business/start-business-vs-employed" },
  { label: "Product Pricing", href: "/business/product-pricing-simulator" },
];

export function SimulatorSearch({ showCategoryFilter = false, initialCategory = "all" }) {
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_SIMULATORS.filter((sim) => {
      if (selectedCategory !== "all" && sim.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        sim.title.toLowerCase().includes(q) ||
        sim.tagline.toLowerCase().includes(q) ||
        sim.category.toLowerCase().includes(q)
      );
    });
  }, [query, selectedCategory]);

  const showLiveDropdown = !showCategoryFilter && query.trim().length > 0;

  return (
    <div className="w-full">
      <div className="surface-card rounded-2xl p-3 sm:p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2"
              style={{ color: "var(--text-muted)" }}
              aria-hidden="true"
            />
            <label htmlFor="simulator-discovery-search" className="sr-only">
              Search decision simulators
            </label>
            <input
              id="simulator-discovery-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder='Ask a decision question, e.g. "freelance", "rent vs buy", "debt", "pricing"...'
              className="min-h-11 w-full rounded-xl border py-2.5 pl-10 pr-4 text-sm"
              style={{
                backgroundColor: "var(--bg-primary)",
                borderColor: "var(--border-strong)",
                color: "var(--text-primary)",
              }}
            />
          </div>

          <Link
            href="/explore"
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition-colors"
            style={{ backgroundColor: "var(--accent-primary)" }}
          >
            Browse All 18
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {showCategoryFilter && (
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Filter by category">
            {[
              { id: "all", label: "All (18)" },
              { id: "career", label: "Career (6)" },
              { id: "money", label: "Money (6)" },
              { id: "business", label: "Business (6)" },
            ].map((tab) => {
              const active = selectedCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSelectedCategory(tab.id)}
                  className="min-h-9 rounded-lg border px-3 py-1.5 text-xs font-semibold"
                  style={{
                    borderColor: active ? "var(--accent-primary)" : "var(--border-subtle)",
                    backgroundColor: active ? "var(--accent-primary-soft)" : "var(--bg-primary)",
                    color: active ? "var(--text-primary)" : "var(--text-secondary)",
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        )}

        {!showCategoryFilter && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium" style={{ color: "var(--text-muted)" }}>
              Popular:
            </span>
            {QUICK_PROMPTS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-full border px-2.5 py-1 text-xs font-medium transition-colors"
                style={{
                  borderColor: "var(--border-subtle)",
                  backgroundColor: "var(--bg-primary)",
                  color: "var(--text-secondary)",
                }}
              >
                {item.label}
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Live dropdown results on Homepage */}
      {showLiveDropdown && (
        <div
          className="surface-card mt-2 rounded-2xl p-3"
          role="region"
          aria-label="Matching simulators"
        >
          {filtered.length === 0 ? (
            <p className="px-2 py-3 text-sm" style={{ color: "var(--text-muted)" }}>
              No simulator matched &ldquo;{query}&rdquo;. Try &ldquo;salary&rdquo;, &ldquo;loan&rdquo;, or &ldquo;hiring&rdquo;.
            </p>
          ) : (
            <ul className="divide-y" style={{ borderColor: "var(--border-subtle)" }}>
              {filtered.slice(0, 6).map((sim) => (
                <li key={sim.id}>
                  <Link
                    href={getSimulatorUrl(sim)}
                    className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 transition-colors hover:opacity-90"
                  >
                    <div>
                      <p className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
                        {sim.title}
                      </p>
                      <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                        {sim.tagline}
                      </p>
                    </div>
                    <span
                      className="shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase"
                      style={{
                        backgroundColor: "var(--accent-primary-soft)",
                        color: "var(--accent-primary)",
                      }}
                    >
                      {sim.category}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Full filtered grid when used on /explore */}
      {showCategoryFilter && (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.length === 0 ? (
            <div className="surface-card col-span-full rounded-2xl p-8 text-center">
              <p className="text-base font-semibold" style={{ color: "var(--text-primary)" }}>
                No simulators found
              </p>
              <p className="mt-1 text-sm" style={{ color: "var(--text-muted)" }}>
                Try clearing your search filter to see all 18 Career, Money, and Business tools.
              </p>
            </div>
          ) : (
            filtered.map((sim) => (
              <Link
                key={sim.id}
                href={getSimulatorUrl(sim)}
                className="surface-card flex flex-col justify-between rounded-2xl p-5 transition-transform hover:-translate-y-0.5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide"
                      style={{
                        backgroundColor:
                          sim.category === "career"
                            ? "var(--accent-primary-soft)"
                            : sim.category === "money"
                              ? "var(--accent-secondary-soft)"
                              : "var(--positive-soft)",
                        color:
                          sim.category === "career"
                            ? "var(--accent-primary)"
                            : sim.category === "money"
                              ? "var(--accent-secondary)"
                              : "var(--positive)",
                      }}
                    >
                      {sim.category}
                    </span>
                    <span className="text-xs tabular-nums" style={{ color: "var(--text-muted)" }}>
                      {sim.defaultHorizon}m default
                    </span>
                  </div>
                  <h2 className="mt-3 text-base font-semibold" style={{ color: "var(--text-primary)" }}>
                    {sim.shortTitle}
                  </h2>
                  <p className="mt-1.5 text-sm" style={{ color: "var(--text-secondary)" }}>
                    {sim.tagline}
                  </p>
                </div>
                <span
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold"
                  style={{ color: "var(--accent-primary)" }}
                >
                  Open Simulator
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </Link>
            ))
          )}
        </div>
      )}
    </div>
  );
}
