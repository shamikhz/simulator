import { roundCurrency, safeDivide, adjustForInflation } from "@/utils/math";
import { resolveHorizon, sentimentFromDelta, createMonthLabel, curToken } from "@/engines/helpers";

/**
 * Models taking a planned career break vs working continuously.
 */
export function calculateCareerBreak(inputs, options = {}) {
  const horizon = Math.max(resolveHorizon(options.horizonMonths, 24), inputs.breakMonths + inputs.jobSearchBufferMonths + 1);
  const {
    currentSavings,
    currentNetMonthlyIncome,
    monthlyLivingExpenses,
    breakMonths,
    oneTimeBreakCost,
    monthlyBreakExtraCost,
    jobSearchBufferMonths,
    postBreakIncomeChangePct,
    savingsYieldPct,
    inflationPct,
  } = inputs;

  const monthlyYield = savingsYieldPct / 1200;
  const totalUnpaidMonths = breakMonths + jobSearchBufferMonths;
  const postBreakIncome = currentNetMonthlyIncome * (1 + postBreakIncomeChangePct / 100);
  const requiredEmergencyFund = roundCurrency(
    oneTimeBreakCost + monthlyLivingExpenses * totalUnpaidMonths + monthlyBreakExtraCost * breakMonths
  );
  const totalBreakCost = roundCurrency(
    oneTimeBreakCost + monthlyBreakExtraCost * breakMonths + currentNetMonthlyIncome * totalUnpaidMonths
  );

  let breakBalance = roundCurrency(currentSavings - oneTimeBreakCost);
  let noBreakBalance = roundCurrency(currentSavings);
  let minBalance = breakBalance;
  let depletionMonth = breakBalance < 0 ? 0 : null;
  let recoveryMonth = null;

  const timeline = [];

  for (let m = 1; m <= horizon; m += 1) {
    noBreakBalance = roundCurrency(
      noBreakBalance * (1 + monthlyYield) + (currentNetMonthlyIncome - monthlyLivingExpenses)
    );

    const isBreak = m <= breakMonths;
    const isSearching = m > breakMonths && m <= totalUnpaidMonths;
    const monthlyIncome = isBreak || isSearching ? 0 : postBreakIncome;
    const monthlyExpense = monthlyLivingExpenses + (isBreak ? monthlyBreakExtraCost : 0);

    breakBalance = roundCurrency(breakBalance * (1 + monthlyYield) + (monthlyIncome - monthlyExpense));

    if (breakBalance < minBalance) {
      minBalance = breakBalance;
    }
    if (depletionMonth === null && breakBalance <= 0) {
      depletionMonth = m;
    }
    if (recoveryMonth === null && m > totalUnpaidMonths && breakBalance >= currentSavings) {
      recoveryMonth = m;
    }

    timeline.push({
      month: m,
      label: createMonthLabel(m),
      withBreakSavings: breakBalance,
      continuousSavings: noBreakBalance,
      monthlyNetFlow: roundCurrency(monthlyIncome - monthlyExpense),
    });
  }

  // Estimate months past horizon to restore initial savings if not recovered yet
  if (recoveryMonth === null && postBreakIncome > monthlyLivingExpenses) {
    let probe = breakBalance;
    for (let m = horizon + 1; m <= 120; m += 1) {
      probe = roundCurrency(probe * (1 + monthlyYield) + (postBreakIncome - monthlyLivingExpenses));
      if (probe >= currentSavings) {
        recoveryMonth = m;
        break;
      }
    }
  }

  const endGap = roundCurrency(breakBalance - noBreakBalance);
  const realEndBalance = adjustForInflation(breakBalance, inflationPct, horizon);
  const monthlyBurn = monthlyLivingExpenses + monthlyBreakExtraCost;
  const runwayMonths = safeDivide(Math.max(0, currentSavings - oneTimeBreakCost), monthlyBurn, 0);

  return {
    valid: true,
    errors: {},
    primaryOutcome: {
      label: "Lowest Savings Point (Trough)",
      value: minBalance,
      format: "currency",
      sublabel:
        minBalance >= 0
          ? `Savings stay positive throughout ${totalUnpaidMonths} unpaid months (Total break cost: ${curToken(totalBreakCost)})`
          : `Shortfall of ${curToken(Math.abs(minBalance))} — savings deplete in month ${depletionMonth}`,
      sentiment: minBalance > monthlyLivingExpenses * 2 ? "positive" : minBalance >= 0 ? "warning" : "negative",
    },
    secondaryMetrics: [
      {
        id: "total_break_cost",
        label: "Total Career Break Cost",
        value: totalBreakCost,
        format: "currency",
        hint: "Foregone salary + upfront & monthly break expenses",
        sentiment: "warning",
      },
      {
        id: "required_fund",
        label: "Required Break Fund",
        value: requiredEmergencyFund,
        format: "currency",
        hint: "Minimum cash needed to cover all unpaid months without debt",
        sentiment: currentSavings >= requiredEmergencyFund ? "positive" : "negative",
      },
      {
        id: "recovery_period",
        label: "Savings Recovery Month",
        value: recoveryMonth ?? 0,
        format: "months",
        hint: recoveryMonth ? "Month savings rebuild back to starting balance" : "Does not recover starting balance at modeled post-break savings",
        sentiment: recoveryMonth && recoveryMonth <= 24 ? "positive" : "warning",
      },
      {
        id: "runway",
        label: "Pre-Return Runway",
        value: roundCurrency(runwayMonths),
        format: "months",
        sentiment: runwayMonths >= totalUnpaidMonths + 2 ? "positive" : runwayMonths >= totalUnpaidMonths ? "warning" : "negative",
      },
    ],
    comparisonOptions: {
      optionAName: "Continuous Work",
      optionBName: "Planned Career Break",
      optionAValue: noBreakBalance,
      optionBValue: breakBalance,
      delta: endGap,
      format: "currency",
      summary: `Taking a ${breakMonths}-month break (+${jobSearchBufferMonths}m search buffer) leaves savings ${curToken(Math.abs(endGap))} ${endGap >= 0 ? "ahead of" : "behind"} continuous work at month ${horizon}.`,
    },
    timeline,
    chartConfig: {
      type: "area",
      title: `Savings Depletion & Recovery Timeline (${horizon} Months)`,
      description: `Compares liquid savings with a ${breakMonths}-month career break and ${jobSearchBufferMonths}-month job search buffer against staying continuously employed.`,
      series: [
        { key: "continuousSavings", label: "Continuous Work", colorToken: "secondary", format: "currency" },
        { key: "withBreakSavings", label: "Career Break Path", colorToken: "primary", format: "currency" },
      ],
      barData: [
        { name: "Required Fund", value: requiredEmergencyFund },
        { name: "Starting Savings", value: currentSavings },
        { name: "Trough Balance", value: minBalance },
        { name: `Month ${horizon} Balance`, value: breakBalance },
      ],
    },
    outcomes: {
      positive: [
        minBalance >= 0
          ? `Your ${curToken(currentSavings)} reserve covers the ${curToken(requiredEmergencyFund)} required break fund with ${curToken(minBalance)} cushion.`
          : "Modeling upfront reveals the exact funding gap before resigning.",
        postBreakIncomeChangePct > 0
          ? `A ${postBreakIncomeChangePct}% post-break pay uplift accelerates savings recovery by month ${recoveryMonth || "post-horizon"}.`
          : `Expected return-to-work salary of ${curToken(postBreakIncome)}/mo resumes positive cashflow after month ${totalUnpaidMonths}.`,
      ],
      negative: [
        `Total wealth gap versus working continuously is ${curToken(Math.abs(endGap))} by month ${horizon}.`,
        depletionMonth !== null
          ? `Savings deplete to zero in month ${depletionMonth}; an extra ${curToken(Math.abs(minBalance))} reserve is needed.`
          : "Unplanned medical or family emergencies during unpaid months require a separate buffer.",
      ],
    },
    insights: {
      whatChanged: `Your lowest savings point reaches ${curToken(minBalance)} (total break cost: ${curToken(totalBreakCost)}; real ending balance: ${curToken(realEndBalance)}).`,
      whyChanged: `One-time break cost (${curToken(oneTimeBreakCost)}) plus ${totalUnpaidMonths} unpaid months of living burn (${curToken(monthlyLivingExpenses)}/mo) draw down reserves before re-entry.`,
      biggestRisk:
        "Job search taking longer than the modeled buffer — every extra month without income costs full living burn plus delayed compounding.",
      mainTradeoff:
        "Intentional time for rest, caregiving, or study versus foregone salary compounding and re-entry uncertainty.",
      sensitiveAssumptions: [
        `Job-search buffer (${jobSearchBufferMonths} mos)`,
        `Monthly living expenses (${curToken(monthlyLivingExpenses)})`,
        `Post-break salary change (${postBreakIncomeChangePct}%)`,
      ],
    },
    formulaBreakdown: [
      { label: "Total Unpaid Months", value: totalUnpaidMonths, format: "months" },
      { label: "Post-Break Monthly Net Pay", value: roundCurrency(postBreakIncome), format: "currency" },
      { label: `Real Savings at Month ${horizon}`, value: realEndBalance, format: "currency" },
    ],
  };
}
