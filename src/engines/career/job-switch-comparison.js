import { roundCurrency, adjustForInflation } from "@/utils/math";
import { resolveHorizon, sentimentFromDelta, createMonthLabel, curToken, scurToken } from "@/engines/helpers";

/**
 * Compares staying at current job vs switching to a new offer,
 * tracking projected income, benefits, expenses, and net savings.
 */
export function calculateJobSwitch(inputs, options = {}) {
  const horizon = resolveHorizon(options.horizonMonths, 12);
  const {
    currentMonthlyNet,
    currentBenefitsMonthly,
    currentAnnualBonus,
    currentRaisePct,
    currentMonthlyExpenses,
    newMonthlyNet,
    newBenefitsMonthly,
    newAnnualBonus,
    newRaisePct,
    newMonthlyExpenses,
    joiningBonus,
    annualEquityValue,
    switchingCostOrGap,
    monthlyExtraCommuteCost,
    inflationPct,
  } = inputs;

  let cumCurrentIncome = 0;
  let cumNewIncome = -switchingCostOrGap + joiningBonus;
  let cumCurrentSavings = 0;
  let cumNewSavings = -switchingCostOrGap + joiningBonus;
  let totalExtraExpenses = roundCurrency(switchingCostOrGap);
  let breakEvenMonth = cumNewSavings >= cumCurrentSavings ? 1 : null;
  const timeline = [];

  for (let m = 1; m <= horizon; m += 1) {
    const yearIdx = Math.floor((m - 1) / 12);
    const curMonthlyComp =
      currentMonthlyNet * Math.pow(1 + currentRaisePct / 100, yearIdx) +
      currentBenefitsMonthly +
      (m % 12 === 0 ? currentAnnualBonus : 0);

    const newMonthlyComp =
      newMonthlyNet * Math.pow(1 + newRaisePct / 100, yearIdx) +
      newBenefitsMonthly +
      annualEquityValue / 12 +
      (m % 12 === 0 ? newAnnualBonus : 0);

    const curNetSave = roundCurrency(curMonthlyComp - currentMonthlyExpenses);
    const newTotalMonthlyExp = roundCurrency(newMonthlyExpenses + monthlyExtraCommuteCost);
    const newNetSave = roundCurrency(newMonthlyComp - newTotalMonthlyExp);

    totalExtraExpenses = roundCurrency(
      totalExtraExpenses + (newTotalMonthlyExp - currentMonthlyExpenses)
    );
    cumCurrentIncome = roundCurrency(cumCurrentIncome + curMonthlyComp);
    cumNewIncome = roundCurrency(cumNewIncome + newMonthlyComp);
    cumCurrentSavings = roundCurrency(cumCurrentSavings + curNetSave);
    cumNewSavings = roundCurrency(cumNewSavings + newNetSave);

    if (breakEvenMonth === null && cumNewSavings >= cumCurrentSavings) {
      breakEvenMonth = m;
    }

    timeline.push({
      month: m,
      label: createMonthLabel(m),
      currentJobSavings: cumCurrentSavings,
      newOfferSavings: cumNewSavings,
      currentJobCumulative: cumCurrentIncome,
      newOfferCumulative: cumNewIncome,
    });
  }

  const netSavingsDelta = roundCurrency(cumNewSavings - cumCurrentSavings);
  const netIncomeDelta = roundCurrency(cumNewIncome - cumCurrentIncome);
  const realSavingsDelta = adjustForInflation(netSavingsDelta, inflationPct, horizon);
  const pctGain = cumCurrentIncome > 0 ? ((cumNewIncome - cumCurrentIncome) / cumCurrentIncome) * 100 : 0;

  return {
    valid: true,
    errors: {},
    primaryOutcome: {
      label: `${horizon}-Month Net Savings Advantage`,
      value: netSavingsDelta,
      format: "signedCurrency",
      sublabel: `New offer net savings (${curToken(cumNewSavings)}) vs current (${curToken(cumCurrentSavings)}); gross comp delta: ${scurToken(netIncomeDelta)}`,
      sentiment: sentimentFromDelta(netSavingsDelta),
    },
    secondaryMetrics: [
      {
        id: "new_cum",
        label: `New Projected Income (${horizon}m)`,
        value: cumNewIncome,
        format: "currency",
        sentiment: "positive",
      },
      {
        id: "new_savings",
        label: `New Est. Net Savings (${horizon}m)`,
        value: cumNewSavings,
        format: "currency",
        sentiment: cumNewSavings >= 0 ? "positive" : "negative",
      },
      {
        id: "extra_expenses",
        label: "Additional Switching + Living Cost",
        value: totalExtraExpenses,
        format: "signedCurrency",
        sentiment: totalExtraExpenses > 0 ? "warning" : "positive",
      },
      {
        id: "breakeven",
        label: "Switching Break-Even Period",
        value: breakEvenMonth ?? 0,
        format: "months",
        hint: breakEvenMonth ? "Month when new offer net savings overtake current role" : "Does not break even within horizon",
        sentiment: breakEvenMonth && breakEvenMonth <= 6 ? "positive" : "warning",
      },
    ],
    comparisonOptions: {
      optionAName: "Stay in Current Role (Net Savings)",
      optionBName: "Accept New Offer (Net Savings)",
      optionAValue: cumCurrentSavings,
      optionBValue: cumNewSavings,
      delta: netSavingsDelta,
      format: "currency",
      summary:
        netSavingsDelta >= 0
          ? `Switching leaves ${curToken(netSavingsDelta)} more in estimated net savings over ${horizon} months (${pctGain.toFixed(1)}% income lift).`
          : `Staying leaves ${curToken(Math.abs(netSavingsDelta))} more in net savings over ${horizon} months.`,
    },
    timeline,
    chartConfig: {
      type: "line",
      title: `Cumulative Net Savings Comparison (${horizon} Months)`,
      description: `Compares staying at your current role versus switching jobs after bonuses, benefits, equity, monthly expenses, commute, and switching costs.`,
      series: [
        { key: "currentJobSavings", label: "Current Role Net Savings", colorToken: "secondary", format: "currency" },
        { key: "newOfferSavings", label: "New Offer Net Savings", colorToken: "primary", format: "currency" },
      ],
      barData: [
        { name: "Current Income", value: cumCurrentIncome },
        { name: "New Offer Income", value: cumNewIncome },
        { name: "Current Net Savings", value: cumCurrentSavings },
        { name: "New Net Savings", value: cumNewSavings },
      ],
    },
    outcomes: {
      positive: [
        netSavingsDelta > 0
          ? `The new offer adds ${curToken(netSavingsDelta)} in cumulative net savings (${pctGain.toFixed(1)}% income lift).`
          : `Staying avoids ${curToken(switchingCostOrGap)} in transition/relocation costs.`,
        annualEquityValue > 0
          ? `Annualized equity adds ${curToken(annualEquityValue / 12)}/mo in modeled value.`
          : "All compensation gains come from liquid salary, benefits, and cash bonuses.",
      ],
      negative: [
        totalExtraExpenses > 0
          ? `Higher living, commute, and switching expenses absorb ${curToken(totalExtraExpenses)} over ${horizon} months.`
          : "No net expense increase modeled from switching.",
        "Annual bonuses and equity values remain subject to company performance and vesting schedules.",
      ],
    },
    insights: {
      whatChanged: `Over ${horizon} months, switching shifts estimated net savings by ${scurToken(netSavingsDelta)} (real inflation-adjusted: ${scurToken(realSavingsDelta)}).`,
      whyChanged:
        breakEvenMonth !== null
          ? `Upfront transition costs (${curToken(switchingCostOrGap)}) minus joining bonus (${curToken(joiningBonus)}) and monthly expense changes recover by month ${breakEvenMonth}.`
          : `Higher expenses and transition costs outweigh the pay raise within ${horizon} months.`,
      biggestRisk:
        "If equity is unvested or the annual bonus is discretionary, leaving before payout reduces realized savings below projection.",
      mainTradeoff:
        "Higher compensation growth trajectory versus established tenure, probation risk, and higher recurring expenses.",
      sensitiveAssumptions: [
        `Monthly expense change (${curToken(newMonthlyExpenses + monthlyExtraCommuteCost - currentMonthlyExpenses)}/mo)`,
        `Switching/relocation cost (${curToken(switchingCostOrGap)})`,
        `Salary growth differential (${newRaisePct}% vs ${currentRaisePct}%)`,
      ],
    },
    formulaBreakdown: [
      { label: "Current Role Projected Income", value: cumCurrentIncome, format: "currency" },
      { label: "New Offer Projected Income", value: cumNewIncome, format: "currency" },
      { label: "Real Net Savings Advantage", value: realSavingsDelta, format: "signedCurrency" },
    ],
  };
}
