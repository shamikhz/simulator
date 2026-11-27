import { Suspense } from "react";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { ScenarioComparisonView } from "@/components/comparison/ScenarioComparisonView";

export const metadata = {
  title: "Scenario Comparison",
  description:
    "Compare Conservative, Moderate, Optimistic, and saved custom scenarios side-by-side across all 18 simulators.",
  alternates: {
    canonical: "/compare",
  },
};

export default function ComparePage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Scenario Comparison" },
        ]}
      />

      <header className="mb-8 max-w-3xl">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl" style={{ color: "var(--text-primary)" }}>
          Compare Scenarios
        </h1>
        <p className="mt-3 text-base" style={{ color: "var(--text-secondary)" }}>
          Compare cautious, balanced, best-case, and your saved plans side by side over the same time period.
        </p>
      </header>

      <Suspense
        fallback={
          <div className="surface-card rounded-2xl p-8 text-sm" style={{ color: "var(--text-muted)" }}>
            Loading comparison workspace...
          </div>
        }
      >
        <ScenarioComparisonView />
      </Suspense>
    </div>
  );
}
