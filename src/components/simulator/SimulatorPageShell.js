import { Suspense } from "react";
import Link from "next/link";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { SimulatorWorkspaceWithQuery } from "@/components/simulator/SimulatorWorkspaceWithQuery";
import { getCategoryById } from "@/data/categories";
import { getSimulatorsByCategory, getSimulatorUrl, getSimulatorByCategoryAndSlug } from "@/data/simulators";

export function buildSimulatorMetadata(category, slug) {
  const simulator = getSimulatorByCategoryAndSlug(category, slug);
  if (!simulator) {
    return { title: "Simulator Not Found" };
  }
  return {
    title: simulator.title,
    description: simulator.description,
    alternates: {
      canonical: `/${simulator.category}/${simulator.slug}`,
    },
    openGraph: {
      title: `${simulator.title} | What If Lab`,
      description: simulator.description,
    },
  };
}

export function SimulatorPageShell({ simulator }) {
  const category = getCategoryById(simulator.category);
  const related = getSimulatorsByCategory(simulator.category).filter(
    (item) => item.id !== simulator.id
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: category?.shortName || simulator.category, href: `/${simulator.category}` },
          { label: simulator.shortTitle },
        ]}
      />

      <Suspense
        fallback={
          <div className="surface-card rounded-2xl p-8 text-sm" style={{ color: "var(--text-muted)" }}>
            Loading simulator workspace...
          </div>
        }
      >
        <SimulatorWorkspaceWithQuery simulatorId={simulator.id} />
      </Suspense>

      <section
        aria-labelledby="related-sims-heading"
        className="no-print mt-12 border-t pt-8"
        style={{ borderColor: "var(--border-subtle)" }}
      >
        <h2 id="related-sims-heading" className="text-lg font-semibold" style={{ color: "var(--text-primary)" }}>
          More {category?.shortName} Simulators
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {related.slice(0, 3).map((rel) => (
            <Link
              key={rel.id}
              href={getSimulatorUrl(rel)}
              className="surface-card rounded-2xl p-4 transition-transform hover:-translate-y-0.5"
            >
              <h3 className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
                {rel.shortTitle}
              </h3>
              <p className="mt-1 text-xs" style={{ color: "var(--text-secondary)" }}>
                {rel.tagline}
              </p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
