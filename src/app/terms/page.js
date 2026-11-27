import { Breadcrumbs } from "@/components/layout/Breadcrumbs";

export const metadata = {
  title: "Terms & Disclaimer",
  description:
    "Simple terms of use and learning disclaimer for What If Lab.",
  alternates: {
    canonical: "/terms",
  },
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Terms & Disclaimer" }]} />

      <article className="surface-card space-y-5 rounded-2xl p-6 sm:p-8">
        <h1 className="text-3xl font-bold tracking-tight" style={{ color: "var(--text-primary)" }}>
          Terms &amp; Disclaimer
        </h1>

        <div
          className="rounded-xl border p-4 text-sm"
          style={{
            borderColor: "var(--warning)",
            backgroundColor: "var(--warning-soft)",
            color: "var(--text-primary)",
          }}
        >
          <strong>Please Note:</strong> What If Lab is a learning and planning tool only. Nothing here is personal financial, investment, tax, legal, or career advice.
        </div>

        <h2 className="text-lg font-semibold" style={{ color: "var(--text-primary)" }}>
          1. Examples Based on Your Numbers
        </h2>
        <p className="text-sm leading-relaxed sm:text-base" style={{ color: "var(--text-secondary)" }}>
          Every result depends completely on the numbers and guesses you enter. Investment returns, home prices, pay raises, freelance work, and business sales are uncertain in real life and are never guaranteed.
        </p>

        <h2 className="text-lg font-semibold" style={{ color: "var(--text-primary)" }}>
          2. Ask a Professional for Big Choices
        </h2>
        <p className="text-sm leading-relaxed sm:text-base" style={{ color: "var(--text-secondary)" }}>
          Before signing big contracts, loans, tax filings, or career changes, talk to a qualified financial advisor, accountant, or lawyer in your area.
        </p>

        <h2 className="text-lg font-semibold" style={{ color: "var(--text-primary)" }}>
          3. No Guarantees
        </h2>
        <p className="text-sm leading-relaxed sm:text-base" style={{ color: "var(--text-secondary)" }}>
          What If Lab is provided &ldquo;as is&rdquo; with no guarantee that results fit your exact situation. You are responsible for the decisions you make.
        </p>
      </article>
    </div>
  );
}
