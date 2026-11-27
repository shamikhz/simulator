import Link from "next/link";
import { Briefcase, Wallet, TrendingUp, ArrowRight, ShieldCheck, Sliders, BarChart3, Eye } from "lucide-react";
import { CATEGORIES } from "@/data/categories";
import { getFeaturedSimulators, getPopularSimulators } from "@/data/simulators";
import { SimulatorSearch } from "@/components/navigation/SimulatorSearch";
import { SimulatorCard } from "@/components/shared/SimulatorCard";
import { ExampleComparisonPreview } from "@/components/comparison/ExampleComparisonPreview";
import { HomepageFaq } from "@/components/shared/HomepageFaq";

const CATEGORY_ICONS = {
  Briefcase,
  Wallet,
  TrendingUp,
};

export const metadata = {
  title: "What If Lab — Before You Decide, See What Could Happen",
  description:
    "Explore possibilities, compare outcomes, and make smarter career, money, and business decisions with 18 simple interactive simulators.",
  alternates: {
    canonical: "/",
  },
};

export default function HomePage() {
  const featured = getFeaturedSimulators().slice(0, 6);
  const popular = getPopularSimulators().slice(0, 6);
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "What If Lab",
    description:
      "Interactive Life Decision Simulator with 18 free tools across Career, Money, and Business.",
    applicationCategory: "EducationalApplication",
    operatingSystem: "Web",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "INR",
    },
  };

  return (
    <div className="mx-auto max-w-7xl space-y-16 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      {/* 2 & 3. Hero Headline & Supporting Description */}
      <section className="mx-auto max-w-4xl text-center">
        <span
          className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wider"
          style={{
            borderColor: "var(--border-subtle)",
            backgroundColor: "var(--bg-secondary)",
            color: "var(--accent-secondary)",
          }}
        >
          18 Free Decision Tools · Career · Money · Business
        </span>

        <h1
          className="mt-5 text-3xl font-bold tracking-tight sm:text-5xl"
          style={{ color: "var(--text-primary)" }}
        >
          Before You Decide, See What Could Happen.
        </h1>

        <p
          className="mx-auto mt-4 max-w-2xl text-base leading-relaxed sm:text-lg"
          style={{ color: "var(--text-secondary)" }}
        >
          Explore possibilities, compare outcomes, and make more informed decisions with interactive simulations.
        </p>

        {/* 4. Prominent Simulator Discovery / Search Area */}
        <div className="mt-8 text-left">
          <SimulatorSearch />
        </div>
      </section>

      {/* 5. Featured Decision Simulators */}
      <section aria-labelledby="featured-heading">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 id="featured-heading" className="text-2xl font-bold tracking-tight" style={{ color: "var(--text-primary)" }}>
              Featured Simulators
            </h2>
            <p className="mt-1 text-sm" style={{ color: "var(--text-muted)" }}>
              Test big life choices with clear, honest numbers.
            </p>
          </div>
          <Link
            href="/explore"
            className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold"
            style={{ color: "var(--accent-primary)" }}
          >
            See all 18 tools
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((sim) => (
            <SimulatorCard key={sim.id} simulator={sim} />
          ))}
        </div>
      </section>

      {/* 6. Three Category Cards */}
      <section aria-labelledby="categories-heading">
        <div className="mb-6">
          <h2 id="categories-heading" className="text-2xl font-bold tracking-tight" style={{ color: "var(--text-primary)" }}>
            Browse by Topic
          </h2>
          <p className="mt-1 text-sm" style={{ color: "var(--text-muted)" }}>
            Six easy-to-use tools in each topic — no sign-up needed, instant answers.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {CATEGORIES.map((cat) => {
            const Icon = CATEGORY_ICONS[cat.iconName] || Briefcase;
            return (
              <Link
                key={cat.id}
                href={`/${cat.slug}`}
                className="surface-card flex flex-col justify-between rounded-2xl p-6 transition-transform hover:-translate-y-0.5"
              >
                <div>
                  <div
                    className="flex h-11 w-11 items-center justify-center rounded-xl"
                    style={{
                      backgroundColor: "var(--accent-primary-soft)",
                      color: "var(--accent-primary)",
                    }}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 text-lg font-semibold" style={{ color: "var(--text-primary)" }}>
                    {cat.name}
                  </h3>
                  <p className="mt-2 text-sm" style={{ color: "var(--text-secondary)" }}>
                    {cat.tagline}
                  </p>
                  <ul className="mt-4 space-y-1.5 text-xs" style={{ color: "var(--text-muted)" }}>
                    {cat.decisionQuestions.map((q) => (
                      <li key={q}>• {q}</li>
                    ))}
                  </ul>
                </div>

                <span
                  className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold"
                  style={{ color: "var(--accent-secondary)" }}
                >
                  Open 6 {cat.shortName} Tools
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 7. Popular Simulations */}
      <section aria-labelledby="popular-heading">
        <div className="mb-6">
          <h2 id="popular-heading" className="text-2xl font-bold tracking-tight" style={{ color: "var(--text-primary)" }}>
            Popular Simulations
          </h2>
          <p className="mt-1 text-sm" style={{ color: "var(--text-muted)" }}>
            Common choices tested by students, workers, freelancers, and new business owners.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {popular.map((sim) => (
            <SimulatorCard key={sim.id} simulator={sim} />
          ))}
        </div>
      </section>

      {/* 8. How It Works */}
      <section aria-labelledby="how-heading">
        <div className="mb-6">
          <h2 id="how-heading" className="text-2xl font-bold tracking-tight" style={{ color: "var(--text-primary)" }}>
            How What If Lab Works
          </h2>
          <p className="mt-1 text-sm" style={{ color: "var(--text-muted)" }}>
            Turn a tough question into clear numbers in under a minute.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            {
              step: "01",
              title: "Enter Your Numbers",
              desc: "Start with ready-made examples or pick Cautious, Balanced, or Best-Case presets and adjust sliders to fit your life.",
              Icon: Sliders,
            },
            {
              step: "02",
              title: "See What Could Happen",
              desc: "View clear totals, charts over 3 to 60 months, and what your money is worth after rising prices (inflation).",
              Icon: BarChart3,
            },
            {
              step: "03",
              title: "Compare & Save Plans",
              desc: "Check the biggest risks and trade-offs, save plans on your device, compare options side by side, or print a report.",
              Icon: Eye,
            },
          ].map((item) => (
            <div key={item.step} className="surface-card rounded-2xl p-6">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold tabular-nums" style={{ color: "var(--accent-secondary)" }}>
                  STEP {item.step}
                </span>
                <item.Icon className="h-5 w-5" style={{ color: "var(--accent-primary)" }} aria-hidden="true" />
              </div>
              <h3 className="mt-3 text-base font-semibold" style={{ color: "var(--text-primary)" }}>
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 9. Example Scenario Comparison */}
      <section aria-labelledby="example-heading">
        <div className="mb-6">
          <h2 id="example-heading" className="text-2xl font-bold tracking-tight" style={{ color: "var(--text-primary)" }}>
            Example Side-by-Side Comparison
          </h2>
          <p className="mt-1 text-sm" style={{ color: "var(--text-muted)" }}>
            Real numbers from our Job vs. Freelancing tool showing how small changes shift the result.
          </p>
        </div>
        <ExampleComparisonPreview />
      </section>

      {/* 10. Trust and Transparency Section */}
      <section
        aria-labelledby="trust-heading"
        className="surface-card rounded-2xl p-6 sm:p-8"
      >
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--positive)" }}>
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>Honest Math · Clear Limits · Private</span>
            </div>
            <h2 id="trust-heading" className="mt-2 text-2xl font-bold tracking-tight" style={{ color: "var(--text-primary)" }}>
              Why Test Your Decision Instead of Guessing?
            </h2>
            <p className="mt-3 text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
              What If Lab never uses random numbers, fake promises, or hidden formulas. Every tool shows how it calculates the answer, compares face value with today&apos;s buying power, and tells you what costs are left out.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/how-it-works"
              className="rounded-xl border px-4 py-2.5 text-sm font-semibold"
              style={{ borderColor: "var(--border-strong)", color: "var(--text-primary)" }}
            >
              How the Math Works
            </Link>
            <Link
              href="/privacy"
              className="rounded-xl border px-4 py-2.5 text-sm font-semibold"
              style={{ borderColor: "var(--border-strong)", color: "var(--text-secondary)" }}
            >
              Your Privacy
            </Link>
          </div>
        </div>
      </section>

      {/* 11. FAQ */}
      <section aria-labelledby="faq-heading">
        <div className="mb-6">
          <h2 id="faq-heading" className="text-2xl font-bold tracking-tight" style={{ color: "var(--text-primary)" }}>
            Common Questions
          </h2>
        </div>
        <HomepageFaq />
      </section>
    </div>
  );
}
