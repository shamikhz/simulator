import Link from "next/link";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";

export const metadata = {
  title: "About What If Lab",
  description:
    "Learn why What If Lab exists and how simple, honest simulations help people test career, money, and business choices.",
  alternates: {
    canonical: "/about",
  },
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "About" }]} />

      <article className="surface-card space-y-6 rounded-2xl p-6 sm:p-8">
        <h1 className="text-3xl font-bold tracking-tight" style={{ color: "var(--text-primary)" }}>
          About What If Lab
        </h1>
        <p className="text-base leading-relaxed" style={{ color: "var(--text-secondary)" }}>
          Most online calculators show just one static number and hide how they got it. Real life choices — switching jobs, starting a business, taking a break from work, paying off debt early, or buying a home — are never just one number. They come with trade-offs, cash ups and downs, and risks if things go slower than planned.
        </p>
        <p className="text-base leading-relaxed" style={{ color: "var(--text-secondary)" }}>
          <strong>What If Lab</strong> gives you clear, honest tools across three everyday topics — Career, Money, and Business. You can adjust any number right away, test cautious vs. best-case setups, view charts over time, and see the risks and limits clearly.
        </p>

        <div className="grid gap-4 pt-2 sm:grid-cols-3">
          {[
            { title: "18 Tools", desc: "Six focused tools each for Career, Money, and Business." },
            { title: "No Sign-Up", desc: "Start right away with everything saved privately on your device." },
            { title: "Honest Math", desc: "Clear formulas with zero random numbers or guesswork." },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-xl border p-4"
              style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-primary)" }}
            >
              <h2 className="text-sm font-semibold" style={{ color: "var(--accent-secondary)" }}>{item.title}</h2>
              <p className="mt-1 text-xs" style={{ color: "var(--text-secondary)" }}>{item.desc}</p>
            </div>
          ))}
        </div>

        <div className="pt-2">
          <Link
            href="/explore"
            className="inline-flex rounded-xl px-5 py-2.5 text-sm font-semibold text-white"
            style={{ backgroundColor: "var(--accent-primary)" }}
          >
            See All 18 Tools
          </Link>
        </div>
      </article>
    </div>
  );
}
