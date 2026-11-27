import { roundCurrency } from "@/utils/math";

/**
 * Shared pure helpers for deterministic simulation engines.
 */

export const SUPPORTED_HORIZONS = [3, 6, 12, 24, 36, 60];

export function resolveHorizon(horizonMonths, fallback = 12) {
  const num = Number(horizonMonths);
  if (SUPPORTED_HORIZONS.includes(num)) return num;
  if (Number.isInteger(num) && num >= 1 && num <= 120) return num;
  return fallback;
}

/**
 * Deterministic calendar month label relative to a reference anchor year/month.
 */
export function formatProjectedMonthYear(monthsAhead, baseDate = new Date()) {
  if (typeof monthsAhead !== "number" || !Number.isFinite(monthsAhead) || monthsAhead <= 0) {
    return "Now";
  }
  const d = new Date(baseDate.getFullYear(), baseDate.getMonth() + Math.round(monthsAhead), 1);
  return d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

export function sentimentFromDelta(delta, threshold = 0) {
  if (delta > threshold) return "positive";
  if (delta < -threshold) return "negative";
  return "neutral";
}

export function createMonthLabel(month) {
  return `M${month}`;
}

/**
 * Currency placeholder tokens resolved at render time by formatEngineProse().
 * Keeps calculation engines completely pure and currency-agnostic.
 */
export function curToken(amount) {
  return `[[cur:${roundCurrency(amount)}]]`;
}

export function scurToken(amount) {
  return `[[scur:${roundCurrency(amount)}]]`;
}
