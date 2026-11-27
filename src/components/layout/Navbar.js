"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, Menu, X, FlaskConical, Bookmark, GitCompareArrows } from "lucide-react";
import { useAppPreferences } from "@/components/layout/ThemeProvider";
import { CURRENCIES } from "@/lib/currency";

const PRIMARY_LINKS = [
  { href: "/explore", label: "Explore", icon: Compass },
  { href: "/career", label: "Career" },
  { href: "/money", label: "Money" },
  { href: "/business", label: "Business" },
  { href: "/compare", label: "Compare", icon: GitCompareArrows },
  { href: "/saved", label: "Saved", icon: Bookmark },
];

export function Navbar() {
  const pathname = usePathname();
  const { currency, setCurrency } = useAppPreferences();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header
      className="no-print sticky top-0 z-40 border-b backdrop-blur-md"
      style={{
        backgroundColor: "color-mix(in srgb, var(--bg-primary) 88%, transparent)",
        borderColor: "var(--border-subtle)",
      }}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-lg py-1 font-semibold tracking-tight"
          style={{ color: "var(--text-primary)" }}
        >
          <span
            className="flex h-9 w-9 items-center justify-center rounded-xl"
            style={{
              backgroundColor: "var(--accent-primary-soft)",
              color: "var(--accent-primary)",
              border: "1px solid var(--border-subtle)",
            }}
          >
            <FlaskConical className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-base sm:text-lg">What If Lab</span>
        </Link>

        <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
          {PRIMARY_LINKS.map((item) => {
            const isActive = pathname === item.href || pathname?.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-lg px-3 py-2 text-sm font-medium transition-colors"
                style={{
                  color: isActive ? "var(--text-primary)" : "var(--text-secondary)",
                  backgroundColor: isActive ? "var(--accent-primary-soft)" : "transparent",
                }}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <label htmlFor="global-currency-select" className="sr-only">
            Display currency
          </label>
          <select
            id="global-currency-select"
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            aria-label="Display currency"
            className="min-h-10 rounded-lg border px-2.5 text-xs font-medium tabular-nums sm:text-sm"
            style={{
              backgroundColor: "var(--bg-secondary)",
              borderColor: "var(--border-subtle)",
              color: "var(--text-primary)",
            }}
          >
            {Object.values(CURRENCIES).map((c) => (
              <option key={c.code} value={c.code}>
                {c.shortLabel}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            className="flex min-h-10 min-w-10 items-center justify-center rounded-lg border md:hidden"
            style={{
              backgroundColor: "var(--bg-secondary)",
              borderColor: "var(--border-subtle)",
              color: "var(--text-primary)",
            }}
          >
            {mobileOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          id="mobile-nav-drawer"
          aria-label="Mobile navigation"
          className="border-t px-4 py-3 md:hidden"
          style={{
            backgroundColor: "var(--bg-secondary)",
            borderColor: "var(--border-subtle)",
          }}
        >
          <div className="grid grid-cols-2 gap-2">
            {PRIMARY_LINKS.map((item) => {
              const isActive = pathname === item.href || pathname?.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="flex min-h-11 items-center rounded-lg border px-3 py-2 text-sm font-medium"
                  style={{
                    borderColor: isActive ? "var(--accent-primary)" : "var(--border-subtle)",
                    backgroundColor: isActive ? "var(--accent-primary-soft)" : "var(--bg-primary)",
                    color: "var(--text-primary)",
                  }}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
          <div className="mt-3 flex flex-wrap gap-3 border-t pt-3 text-xs" style={{ borderColor: "var(--border-subtle)", color: "var(--text-muted)" }}>
            <Link href="/how-it-works" onClick={() => setMobileOpen(false)}>How It Works</Link>
            <Link href="/about" onClick={() => setMobileOpen(false)}>About</Link>
            <Link href="/privacy" onClick={() => setMobileOpen(false)}>Privacy</Link>
            <Link href="/terms" onClick={() => setMobileOpen(false)}>Terms</Link>
          </div>
        </nav>
      )}
    </header>
  );
}
