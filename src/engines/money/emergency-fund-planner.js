import { roundCurrency, safeDivide, annualPctToMonthlyEffective, adjustForInflation } from "@/utils/math";
import { resolveHorizon, createMonthLabel, curToken, formatProjectedMonthYear } from "@/engines/helpers";

/**
 * Models emergency fund buildup, runway coverage, completion date, and resilience to a shock draw.
 */
export function calculateEmergencyFund(inputs, options = {}) {
  const horizon = resolveHorizon(options.horizonMonths, 12);
  const {
    monthlyEssentialExpenses,
    targetCoverageMonths,
    currentEmergencySavings,
    monthlyContribution,
    annualYieldPct,
    inflationPct,
    simulatedShockAmount,
    shockMonth,
  } = inputs;

  const targetFund = roundCurrency(monthlyEssentialExpenses * targetCoverageMonths);
  const monthlyRate = annualPctToMonthlyEffective(annualYieldPct);

  let balance = roundCurrency(currentEmergencySavings);
  let monthsToTarget = balance >= targetFund ? 0 : null;
  const timeline = [];

  for (let m = 1; m <= horizon; m += 1) {
    balance = roundCurrency(balance * (1 + monthlyRate) + monthlyContribution);
    if (simulatedShockAmount > 0 && shockMonth > 0 && m === shockMonth) {
      balance = Math.max(0, roundCurrency(balance - simulatedShockAmount));
    }

    if (monthsToTarget === null && balance >= targetFund) {
      monthsToTarget = m;
    }

    const realBal = adjustForInflation(balance, inflationPct, m);

    timeline.push({
      month: m,
      label: createMonthLabel(m),
      nominalReserve: balance,
      realReserve: realBal,
      targetReserve: targetFund,
    });
  }

  if (monthsToTarget === null && monthlyContribution > 0) {
    let probeBal = balance;
    for (let m = horizon + 1; m <= 240; m += 1) {
      probeBal = roundCurrency(probeBal * (1 + monthlyRate) + monthlyContribution);
      if (simulatedShockAmount > 0 && shockMonth > 0 && m === shockMonth) {
        probeBal = Math.max(0, roundCurrency(probeBal - simulatedShockAmount));
      }
      if (probeBal >= targetFund) {
        monthsToTarget = m;
        break;
      }
    }
  }

  const endReal = adjustForInflation(balance, inflationPct, horizon);
  const currentCoverageMonths = safeDivide(currentEmergencySavings, monthlyEssentialExpenses, 0);
  const endingCoverageMonths = safeDivide(balance, monthlyEssentialExpenses, 0);
  const remainingGapToday = roundCurrency(Math.max(0, targetFund - currentEmergencySavings));
  const completionDate =
    monthsToTarget !== null ? formatProjectedMonthYear(monthsToTarget) : "Beyond 20 yrs";

  return {
    valid: true,
    errors: {},
    primaryOutcome: {
      label: `Recommended Emergency Fund Target (${targetCoverageMonths} Mos)`,
      value: targetFund,
      format: "currency",
      sublabel: `Current coverage: ${currentCoverageMonths.toFixed(1)} mos (${curToken(currentEmergencySavings)}); reaches ${curToken(balance)} (${endingCoverageMonths.toFixed(1)} mos) by month ${horizon}`,
      sentiment: balance >= targetFund ? "positive" : endingCoverageMonths >= targetCoverageMonths * 0.6 ? "warning" : "negative",
    },
    secondaryMetrics: [
      {
        id: "current_coverage",
        label: "Current Savings Coverage",
        value: currentCoverageMonths,
        format: "months",
        sentiment: currentCoverageMonths >= targetCoverageMonths ? "positive" : "warning",
      },
      {
        id: "remaining_gap",
        label: "Remaining Gap Today",
        value: remainingGapToday,
        format: "currency",
        sentiment: remainingGapToday === 0 ? "positive" : "warning",
      },
      {
        id: "completion_date",
        label: "Est. Target Completion",
        value: monthsToTarget === 0 ? "Funded Now" : completionDate,
        format: "text",
        hint: monthsToTarget !== null ? `${monthsToTarget} month(s) at ${curToken(monthlyContribution)}/mo` : "Increase monthly contribution",
        sentiment: monthsToTarget !== null && monthsToTarget <= 12 ? "positive" : "warning",
      },
      {
        id: "real_reserve",
        label: `Month ${horizon} Real Reserve`,
        value: endReal,
        format: "currency",
        sentiment: "neutral",
      },
    ],
    comparisonOptions: {
      optionAName: "Target Emergency Fund",
      optionBName: `Projected Balance (${horizon}m)`,
      optionAValue: targetFund,
      optionBValue: balance,
      delta: roundCurrency(balance - targetFund),
      format: "currency",
      summary:
        balance >= targetFund
          ? `Exceeds your ${targetCoverageMonths}-month target by ${curToken(balance - targetFund)} at month ${horizon}.`
          : `Reaches ${((balance / (targetFund || 1)) * 100).toFixed(0)}% of target at month ${horizon}.`,
    },
    timeline,
    chartConfig: {
      type: "area",
      title: `Emergency Reserve Growth vs. Target (${horizon} Months)`,
      description: `Tracks nominal and inflation-adjusted emergency savings against your ${targetCoverageMonths}-month essential expense target.`,
      series: [
        { key: "nominalReserve", label: "Nominal Reserve", colorToken: "primary", format: "currency" },
        { key: "realReserve", label: "Real Purchasing Power", colorToken: "secondary", format: "currency" },
      ],
      barData: [
        { name: "Starting Savings", value: currentEmergencySavings },
        { name: `Month ${horizon} Reserve`, value: balance },
        { name: "Target Fund", value: targetFund },
      ],
    },
    outcomes: {
      positive: [
        `Runway expands from ${currentCoverageMonths.toFixed(1)} months today to ${endingCoverageMonths.toFixed(1)} months by month ${horizon}.`,
        monthsToTarget !== null
          ? `Full ${targetCoverageMonths}-month safety buffer is achieved in ${monthsToTarget} month(s) (~${completionDate}).`
          : "Monthly savings steadily expand your financial shock absorber.",
      ],
      negative: [
        `Inflation at ${inflationPct}%/yr reduces real purchasing power by ${curToken(balance - endReal)} over ${horizon} months.`,
        simulatedShockAmount > 0 && shockMonth > 0
          ? `A modeled emergency draw of ${curToken(simulatedShockAmount)} in month ${shockMonth} temporarily lowers your runway.`
          : "Uninsured major medical or dependent emergencies could exceed the modeled coverage months.",
      ],
    },
    insights: {
      whatChanged: `Your reserve reaches ${curToken(balance)} (${endingCoverageMonths.toFixed(1)} months of essentials; real purchasing power: ${curToken(endReal)}) in ${horizon} months.`,
      whyChanged: `Contributing ${curToken(monthlyContribution)}/mo at ${annualYieldPct}% APY builds ${curToken(balance - currentEmergencySavings)} net of any simulated shock.`,
      biggestRisk:
        "Keeping emergency funds in illiquid or volatile assets, or leaving idle cash below inflation without periodic top-ups.",
      mainTradeoff:
        "Lower return in liquid cash/high-yield savings versus higher-yielding long-term investments that carry drawdown risk.",
      sensitiveAssumptions: [
        `Monthly essential expenses (${curToken(monthlyEssentialExpenses)})`,
        `Monthly contribution (${curToken(monthlyContribution)})`,
        `Simulated shock (${curToken(simulatedShockAmount)})`,
      ],
    },
    formulaBreakdown: [
      { label: "Target Fund (Essentials × Months)", value: targetFund, format: "currency" },
      { label: "Projected Month-End Balance", value: balance, format: "currency" },
      { label: "Inflation Erosion Over Horizon", value: roundCurrency(balance - endReal), format: "currency" },
    ],
  };
}
