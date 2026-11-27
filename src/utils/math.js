/**
 * Pure deterministic mathematical and financial helper functions.
 * Uses integer minor-unit scaling where exact decimal precision is needed.
 */

export function isFiniteNumber(value) {
  return typeof value === "number" && Number.isFinite(value);
}

export function clamp(value, min, max) {
  if (!isFiniteNumber(value)) return min;
  return Math.min(Math.max(value, min), max);
}

export function roundTo(value, decimals = 2) {
  if (!isFiniteNumber(value)) return 0;
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON * Math.sign(value)) * factor) / factor;
}

export function toMinorUnits(amount) {
  if (!isFiniteNumber(amount)) return 0;
  return Math.round(amount * 100);
}

export function fromMinorUnits(minorUnits) {
  if (!isFiniteNumber(minorUnits)) return 0;
  return Math.round(minorUnits) / 100;
}

export function roundCurrency(amount) {
  return fromMinorUnits(toMinorUnits(amount));
}

export function safeDivide(numerator, denominator, fallback = 0) {
  if (!isFiniteNumber(numerator) || !isFiniteNumber(denominator) || denominator === 0) {
    return fallback;
  }
  const result = numerator / denominator;
  return Number.isFinite(result) ? result : fallback;
}

/**
 * Nominal monthly interest rate used in standard loan/EMI schedules (APR / 12).
 */
export function annualPctToMonthlyNominal(annualRatePct) {
  if (!isFiniteNumber(annualRatePct)) return 0;
  return annualRatePct / 1200;
}

/**
 * Effective monthly compounding rate from an annual rate: (1 + r)^(1/12) - 1.
 */
export function annualPctToMonthlyEffective(annualRatePct) {
  if (!isFiniteNumber(annualRatePct) || annualRatePct <= -100) return 0;
  return Math.pow(1 + annualRatePct / 100, 1 / 12) - 1;
}

/**
 * Standard level-payment EMI calculation with 0% interest guard.
 */
export function calculateMonthlyEmi(principal, annualRatePct, tenureMonths) {
  if (principal <= 0 || tenureMonths <= 0) return 0;
  const monthlyRate = annualPctToMonthlyNominal(annualRatePct);
  if (monthlyRate === 0) {
    return roundCurrency(principal / tenureMonths);
  }
  const factor = Math.pow(1 + monthlyRate, tenureMonths);
  const emi = (principal * monthlyRate * factor) / (factor - 1);
  return roundCurrency(emi);
}

/**
 * Adjusts a nominal future amount into constant today's purchasing power.
 */
export function adjustForInflation(nominalAmount, annualInflationPct, months) {
  if (!isFiniteNumber(nominalAmount)) return 0;
  if (!isFiniteNumber(annualInflationPct) || annualInflationPct === 0 || months <= 0) {
    return roundCurrency(nominalAmount);
  }
  const years = months / 12;
  const deflator = Math.pow(1 + annualInflationPct / 100, years);
  return roundCurrency(safeDivide(nominalAmount, deflator, nominalAmount));
}

/**
 * Projects future value month-by-month with beginning-or-end contributions in integer cents.
 */
export function projectCompoundBalance(initialAmount, monthlyContribution, annualRatePct, months) {
  let balanceMinor = toMinorUnits(initialAmount);
  const monthlyRate = annualPctToMonthlyEffective(annualRatePct);
  const contributionMinor = toMinorUnits(monthlyContribution);

  for (let m = 1; m <= months; m += 1) {
    balanceMinor = Math.round(balanceMinor * (1 + monthlyRate)) + contributionMinor;
  }

  return fromMinorUnits(balanceMinor);
}
