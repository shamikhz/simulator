import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getSimulatorUrl } from "@/data/simulators";

export function SimulatorCard({ simulator }) {
  const badgeColors =
    simulator.category === "career"
      ? { bg: "var(--accent-primary-soft)", fg: "var(--accent-primary)" }
      : simulator.category === "money"
        ? { bg: "var(--accent-secondary-soft)", fg: "var(--accent-secondary)" }
        : { bg: "var(--positive-soft)", fg: "var(--positive)" };

  return (
    <Link
      href={getSimulatorUrl(simulator)}
      className="surface-card flex flex-col justify-between rounded-2xl p-5 transition-transform hover:-translate-y-0.5"
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <span
            className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide"
            style={{ backgroundColor: badgeColors.bg, color: badgeColors.fg }}
          >
            {simulator.category}
          </span>
          <span className="text-xs tabular-nums" style={{ color: "var(--text-muted)" }}>
            {simulator.defaultHorizon}m default
          </span>
        </div>

        <h3 className="mt-3 text-base font-semibold" style={{ color: "var(--text-primary)" }}>
          {simulator.shortTitle}
        </h3>
        <p className="mt-1.5 text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
          {simulator.tagline}
        </p>
      </div>

      <div className="mt-4 flex items-center justify-between border-t pt-3" style={{ borderColor: "var(--border-subtle)" }}>
        <span className="text-xs" style={{ color: "var(--text-muted)" }}>
          3 presets · Live charts
        </span>
        <span className="inline-flex items-center gap-1 text-xs font-semibold" style={{ color: "var(--accent-primary)" }}>
          Try It
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}
