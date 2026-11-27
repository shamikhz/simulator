import Link from "next/link";
import { ChevronRight } from "lucide-react";

export function Breadcrumbs({ items }) {
  return (
    <nav aria-label="Breadcrumb" className="no-print mb-5">
      <ol className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm" style={{ color: "var(--text-muted)" }}>
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <li key={item.href || item.label} className="flex items-center gap-1.5">
              {idx > 0 && <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
              {isLast || !item.href ? (
                <span aria-current="page" className="font-medium" style={{ color: "var(--text-primary)" }}>
                  {item.label}
                </span>
              ) : (
                <Link href={item.href} className="hover:underline" style={{ color: "var(--text-secondary)" }}>
                  {item.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
