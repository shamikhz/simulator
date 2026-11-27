"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

const FAQS = [
  {
    q: "How is What If Lab different from a regular calculator?",
    a: "A regular calculator gives you just one answer. What If Lab lets you test cautious, balanced, and best-case situations, see charts over months or years, compare two choices side by side, and spot hidden risks.",
  },
  {
    q: "Are these numbers guaranteed to happen?",
    a: "No. Every tool uses plain math based on the numbers you type in. It helps you learn and plan, and is not personal financial, legal, or career advice.",
  },
  {
    q: "Do I need an account? Is my data sent anywhere?",
    a: "No sign-up is needed, and your numbers stay strictly on your own device in your browser. You can download a backup or delete your saved plans anytime.",
  },
  {
    q: "Can I use currencies other than INR?",
    a: "Yes. Indian Rupees (INR ₹) is the default, and you can switch to USD ($), EUR (€), or GBP (£) anytime using the top menu.",
  },
];

export function HomepageFaq() {
  const [openIdx, setOpenIdx] = useState(0);

  return (
    <div className="surface-card divide-y rounded-2xl p-5 sm:p-6" style={{ borderColor: "var(--border-subtle)" }}>
      {FAQS.map((item, idx) => {
        const isOpen = openIdx === idx;
        return (
          <div key={item.q} className="py-4 first:pt-0 last:pb-0">
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenIdx(isOpen ? -1 : idx)}
              className="flex w-full items-center justify-between gap-3 text-left text-sm font-semibold sm:text-base"
              style={{ color: "var(--text-primary)" }}
            >
              <span>{item.q}</span>
              {isOpen ? (
                <ChevronUp className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
            </button>
            {isOpen && (
              <p className="mt-2 text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                {item.a}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
