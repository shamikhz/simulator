import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { SavedScenariosManager } from "@/components/shared/SavedScenariosManager";

export const metadata = {
  title: "Saved Scenarios",
  description:
    "Reopen, duplicate, delete, export, or import your locally saved What If Lab decision scenarios.",
  alternates: {
    canonical: "/saved",
  },
};

export default function SavedPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Saved Scenarios" },
        ]}
      />

      <header className="mb-8 max-w-3xl">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl" style={{ color: "var(--text-primary)" }}>
          Saved Plans
        </h1>
        <p className="mt-3 text-base" style={{ color: "var(--text-secondary)" }}>
          Reopen your saved plans, rename or copy them, or download a backup file.
        </p>
      </header>

      <SavedScenariosManager />
    </div>
  );
}
