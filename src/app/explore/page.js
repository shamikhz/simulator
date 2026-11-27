import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { SimulatorSearch } from "@/components/navigation/SimulatorSearch";

export const metadata = {
  title: "Explore All 18 Decision Simulators",
  description:
    "Browse and search all 18 Career, Money, and Business decision simulators in What If Lab.",
  alternates: {
    canonical: "/explore",
  },
};

export default function ExplorePage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Explore Simulators" },
        ]}
      />

      <header className="mb-8 max-w-3xl">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl" style={{ color: "var(--text-primary)" }}>
          Explore All 18 Tools
        </h1>
        <p className="mt-3 text-base" style={{ color: "var(--text-secondary)" }}>
          Search by keyword or pick Career, Money, or Business to test your numbers before deciding.
        </p>
      </header>

      <SimulatorSearch showCategoryFilter />
    </div>
  );
}
