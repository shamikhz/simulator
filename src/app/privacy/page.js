import { Breadcrumbs } from "@/components/layout/Breadcrumbs";

export const metadata = {
  title: "Privacy Policy",
  description:
    "What If Lab runs 100% on your device with no accounts, no tracking cookies, and no server storage of your numbers.",
  alternates: {
    canonical: "/privacy",
  },
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Privacy Policy" }]} />

      <article className="surface-card space-y-5 rounded-2xl p-6 sm:p-8">
        <h1 className="text-3xl font-bold tracking-tight" style={{ color: "var(--text-primary)" }}>
          Privacy Policy
        </h1>
        <p className="text-sm leading-relaxed sm:text-base" style={{ color: "var(--text-secondary)" }}>
          What If Lab keeps your information on your own device. You do not need an account, email address, or login to use any tool.
        </p>

        <h2 className="text-lg font-semibold" style={{ color: "var(--text-primary)" }}>
          1. Stored Only on Your Browser
        </h2>
        <p className="text-sm leading-relaxed sm:text-base" style={{ color: "var(--text-secondary)" }}>
          All math runs right inside your browser. Saved plans, recently opened tools, and your currency choice are saved only on your device using browser storage (<code className="rounded px-1.5 py-0.5 text-xs" style={{ backgroundColor: "var(--bg-subtle)" }}>localStorage</code>).
        </p>

        <h2 className="text-lg font-semibold" style={{ color: "var(--text-primary)" }}>
          2. Full Control Over Your Data
        </h2>
        <p className="text-sm leading-relaxed sm:text-base" style={{ color: "var(--text-secondary)" }}>
          You can view, download as a JSON file, or permanently delete any or all saved plans anytime from the Saved Scenarios page or by clearing your browser data.
        </p>

        <h2 className="text-lg font-semibold" style={{ color: "var(--text-primary)" }}>
          3. No Ad Trackers
        </h2>
        <p className="text-sm leading-relaxed sm:text-base" style={{ color: "var(--text-secondary)" }}>
          What If Lab does not use third-party ad trackers or sell your personal numbers.
        </p>
      </article>
    </div>
  );
}
