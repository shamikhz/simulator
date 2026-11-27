import Link from "next/link";
import { FlaskConical } from "lucide-react";

export function Footer() {
  return (
    <footer
      className="no-print border-t py-12"
      style={{
        backgroundColor: "var(--bg-secondary)",
        borderColor: "var(--border-subtle)",
      }}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-1">
            <Link href="/" className="flex items-center gap-2 font-semibold" style={{ color: "var(--text-primary)" }}>
              <FlaskConical className="h-5 w-5" style={{ color: "var(--accent-primary)" }} aria-hidden="true" />
              <span>What If Lab</span>
            </Link>
            <p className="mt-3 text-sm" style={{ color: "var(--text-muted)" }}>
              Clear, honest decision tools for career, money, and business choices.
            </p>
            <p className="mt-3 text-xs" style={{ color: "var(--text-muted)" }}>
              For learning and planning only — not personal financial, legal, or career advice.
            </p>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--text-primary)" }}>
              Categories
            </h2>
            <ul className="mt-3 space-y-2 text-sm" style={{ color: "var(--text-secondary)" }}>
              <li><Link href="/career" className="hover:underline">Career Simulators</Link></li>
              <li><Link href="/money" className="hover:underline">Money Simulators</Link></li>
              <li><Link href="/business" className="hover:underline">Business Simulators</Link></li>
              <li><Link href="/explore" className="hover:underline">Explore All 18 Tools</Link></li>
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--text-primary)" }}>
              Workspace
            </h2>
            <ul className="mt-3 space-y-2 text-sm" style={{ color: "var(--text-secondary)" }}>
              <li><Link href="/compare" className="hover:underline">Scenario Comparison</Link></li>
              <li><Link href="/saved" className="hover:underline">Saved Scenarios</Link></li>
              <li><Link href="/how-it-works" className="hover:underline">How It Works</Link></li>
              <li><Link href="/about" className="hover:underline">About What If Lab</Link></li>
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--text-primary)" }}>
              Trust &amp; Legal
            </h2>
            <ul className="mt-3 space-y-2 text-sm" style={{ color: "var(--text-secondary)" }}>
              <li><Link href="/privacy" className="hover:underline">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:underline">Terms &amp; Disclaimer</Link></li>
            </ul>
            <p className="mt-4 text-xs" style={{ color: "var(--text-muted)" }}>
              100% private. Your numbers never leave your browser.
            </p>
          </div>
        </div>

        <div
          className="mt-10 flex flex-col items-start justify-between gap-2 border-t pt-6 text-xs sm:flex-row sm:items-center"
          style={{ borderColor: "var(--border-subtle)", color: "var(--text-muted)" }}
        >
          <p>© {new Date().getFullYear()} What If Lab. Simple Life Decision Simulator.</p>
          <p>No sign-up needed. Supports INR (default), USD, EUR, GBP.</p>
        </div>
      </div>
    </footer>
  );
}
