import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { SimulatorCard } from "@/components/shared/SimulatorCard";
import { getCategoryById, CATEGORIES } from "@/data/categories";
import { getSimulatorsByCategory } from "@/data/simulators";

export function CategoryLandingView({ categoryId }) {
  const category = getCategoryById(categoryId);
  const simulators = getSimulatorsByCategory(categoryId);
  const otherCategories = CATEGORIES.filter((c) => c.id !== categoryId);

  if (!category) return null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: category.shortName },
        ]}
      />

      <header className="mb-8 max-w-3xl">
        <span
          className="rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wider"
          style={{
            backgroundColor: "var(--accent-primary-soft)",
            color: "var(--accent-primary)",
          }}
        >
          6 Free Tools
        </span>
        <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl" style={{ color: "var(--text-primary)" }}>
          {category.name}
        </h1>
        <p className="mt-3 text-base leading-relaxed" style={{ color: "var(--text-secondary)" }}>
          {category.description}
        </p>
      </header>

      <section aria-label={`${category.shortName} simulators`}>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {simulators.map((sim) => (
            <SimulatorCard key={sim.id} simulator={sim} />
          ))}
        </div>
      </section>

      <section className="mt-12 border-t pt-8" style={{ borderColor: "var(--border-subtle)" }}>
        <h2 className="text-lg font-semibold" style={{ color: "var(--text-primary)" }}>
          Explore Other Decision Categories
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {otherCategories.map((other) => (
            <Link
              key={other.id}
              href={`/${other.slug}`}
              className="surface-card flex items-center justify-between gap-4 rounded-2xl p-5"
            >
              <div>
                <h3 className="text-base font-semibold" style={{ color: "var(--text-primary)" }}>
                  {other.name}
                </h3>
                <p className="mt-1 text-xs sm:text-sm" style={{ color: "var(--text-muted)" }}>
                  {other.tagline}
                </p>
              </div>
              <ArrowRight className="h-5 w-5 shrink-0" style={{ color: "var(--accent-primary)" }} aria-hidden="true" />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
