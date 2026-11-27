import Link from "next/link";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";

export const metadata = {
  title: "How It Works",
  description:
    "See how What If Lab calculates results, handles rising prices (inflation), and explains what is left out.",
  alternates: {
    canonical: "/how-it-works",
  },
};

export default function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "How It Works" }]} />

      <article className="surface-card space-y-6 rounded-2xl p-6 sm:p-8">
        <h1 className="text-3xl font-bold tracking-tight" style={{ color: "var(--text-primary)" }}>
          How What If Lab Works
        </h1>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold" style={{ color: "var(--text-primary)" }}>
            1. Clear Month-by-Month Math
          </h2>
          <p className="text-sm leading-relaxed sm:text-base" style={{ color: "var(--text-secondary)" }}>
            Every tool works out your cash flow, loan payments, or business costs month by month directly from the numbers you enter. Entering the same numbers always gives the exact same answer — never random guesses.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold" style={{ color: "var(--text-primary)" }}>
            2. Face Value vs. Today&apos;s Buying Power
          </h2>
          <p className="text-sm leading-relaxed sm:text-base" style={{ color: "var(--text-secondary)" }}>
            When prices rise over time (inflation), future money buys less. Where it matters — like salary growth, emergency funds, career breaks, and renting vs. buying — What If Lab shows both the future rupee/dollar amount and what it is worth in today&apos;s money.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold" style={{ color: "var(--text-primary)" }}>
            3. Quick Scenarios &amp; Time Ranges
          </h2>
          <p className="text-sm leading-relaxed sm:text-base" style={{ color: "var(--text-secondary)" }}>
            Instead of looking at just one rosy guess, every tool gives you Conservative (cautious), Moderate (balanced), and Optimistic (best-case) presets plus different time lengths so you can see when things break even.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold" style={{ color: "var(--text-primary)" }}>
            4. Clear Limits &amp; Missing Costs
          </h2>
          <p className="text-sm leading-relaxed sm:text-base" style={{ color: "var(--text-secondary)" }}>
            No tool can predict every tax rule, market dip, or life surprise. Each simulator clearly lists what is left out and which numbers change your answer the most.
          </p>
        </section>

        <div className="pt-2">
          <Link
            href="/compare"
            className="inline-flex rounded-xl px-5 py-2.5 text-sm font-semibold text-white"
            style={{ backgroundColor: "var(--accent-primary)" }}
          >
            Compare Scenarios Side by Side
          </Link>
        </div>
      </article>
    </div>
  );
}
