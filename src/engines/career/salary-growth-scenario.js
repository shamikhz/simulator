import { roundCurrency, adjustForInflation } from "@/utils/math";
import { resolveHorizon, sentimentFromDelta, createMonthLabel, curToken } from "@/engines/helpers";

/**
 * Models nominal vs real salary progression, annual totals, promotions, and cumulative savings.
 */
export function calculateSalaryGrowth(inputs, options = {}) {
  const horizon = resolveHorizon(options.horizonMonths, 24);
  const {
    startingMonthlyNet,
    annualRaisePct,
    expectedPromotionsCount,
    promotionBumpPct,
    promotionMonth,
    savingsRatePct,
    inflationPct,
    annualBonusPct,
  } = inputs;

  // Build deterministic promotion months spaced evenly from first promotionMonth
  const promoMonths = new Set();
  if (expectedPromotionsCount > 0 && promotionMonth > 0) {
    const spacing = Math.max(12, Math.floor((horizon - promotionMonth) / Math.max(1, expectedPromotionsCount - 1)) || 12);
    for (let i = 0; i < expectedPromotionsCount; i += 1) {
      const m = promotionMonth + i * spacing;
      if (m <= horizon) promoMonths.add(m);
    }
  }

  let cumNominalIncome = 0;
  let cumRealIncome = 0;
  let cumSavings = 0;
  let currentSalary = startingMonthlyNet;
  const yearlySnapshots = [];
  let yearAccum = 0;
  const timeline = [];

  for (let m = 1; m <= horizon; m += 1) {
    if (m > 1 && (m - 1) % 12 === 0) {
      currentSalary = currentSalary * (1 + annualRaisePct / 100);
    }
    if (promoMonths.has(m)) {
      currentSalary = currentSalary * (1 + promotionBumpPct / 100);
    }

    const bonusThisMonth = m % 12 === 0 ? currentSalary * 12 * (annualBonusPct / 100) : 0;
    const nominalMonth = roundCurrency(currentSalary + bonusThisMonth);
    const realMonth = adjustForInflation(currentSalary, inflationPct, m);
    const monthlySaved = roundCurrency(nominalMonth * (savingsRatePct / 100));

    yearAccum = roundCurrency(yearAccum + nominalMonth);
    cumNominalIncome = roundCurrency(cumNominalIncome + nominalMonth);
    cumRealIncome = roundCurrency(cumRealIncome + adjustForInflation(nominalMonth, inflationPct, m));
    cumSavings = roundCurrency(cumSavings + monthlySaved);

    if (m % 12 === 0 || m === horizon) {
      const yrNum = Math.ceil(m / 12);
      yearlySnapshots.push({
        label: `Year ${yrNum} Annual Earnings`,
        value: yearAccum,
        format: "currency",
      });
      yearAccum = 0;
    }

    timeline.push({
      month: m,
      label: createMonthLabel(m),
      nominalMonthlySalary: roundCurrency(currentSalary),
      realMonthlySalary: realMonth,
      cumulativeSavings: cumSavings,
    });
  }

  const endNominal = roundCurrency(currentSalary);
  const endReal = adjustForInflation(endNominal, inflationPct, horizon);
  const realGrowthPct = startingMonthlyNet > 0 ? ((endReal - startingMonthlyNet) / startingMonthlyNet) * 100 : 0;
  const nominalGrowthPct = startingMonthlyNet > 0 ? ((endNominal - startingMonthlyNet) / startingMonthlyNet) * 100 : 0;

  return {
    valid: true,
    errors: {},
    primaryOutcome: {
      label: `Ending Real Monthly Pay (Month ${horizon})`,
      value: endReal,
      format: "currency",
      sublabel: `Nominal pay reaches ${curToken(endNominal)}/mo (${nominalGrowthPct.toFixed(1)}% nominal vs ${realGrowthPct.toFixed(1)}% real growth)`,
      sentiment: sentimentFromDelta(endReal - startingMonthlyNet),
    },
    secondaryMetrics: [
      {
        id: "end_nominal",
        label: "Ending Nominal Salary",
        value: endNominal,
        format: "currency",
        sentiment: "neutral",
      },
      {
        id: "real_growth",
        label: "Real Purchasing Growth",
        value: realGrowthPct,
        format: "percent",
        sentiment: sentimentFromDelta(realGrowthPct),
      },
      {
        id: "cum_income",
        label: `${horizon}m Cumulative Earnings`,
        value: cumNominalIncome,
        format: "currency",
        sentiment: "positive",
      },
      {
        id: "cum_savings",
        label: `${horizon}m Projected Savings`,
        value: cumSavings,
        format: "currency",
        sentiment: "positive",
      },
    ],
    comparisonOptions: {
      optionAName: "Nominal Ending Salary",
      optionBName: "Inflation-Adjusted Real Salary",
      optionAValue: endNominal,
      optionBValue: endReal,
      delta: roundCurrency(endNominal - endReal),
      format: "currency",
      summary: `Inflation of ${inflationPct}%/yr erodes ${curToken(endNominal - endReal)}/mo of nominal salary growth by month ${horizon}.`,
    },
    timeline,
    chartConfig: {
      type: "line",
      title: `Nominal vs. Real Monthly Salary (${horizon} Months)`,
      description: `Shows monthly salary growth in nominal terms versus constant purchasing power adjusted for ${inflationPct}% annual inflation.`,
      series: [
        { key: "nominalMonthlySalary", label: "Nominal Monthly Pay", colorToken: "primary", format: "currency" },
        { key: "realMonthlySalary", label: "Real Purchasing Power", colorToken: "secondary", format: "currency" },
      ],
      barData: [
        { name: "Starting Pay", value: startingMonthlyNet },
        { name: `Month ${horizon} Real`, value: endReal },
        { name: `Month ${horizon} Nominal`, value: endNominal },
      ],
    },
    outcomes: {
      positive: [
        realGrowthPct > 0
          ? `Compensation outpaces ${inflationPct}% inflation by ${realGrowthPct.toFixed(1)}% in real purchasing power.`
          : "Maintaining a disciplined savings rate builds capital even when raises match inflation.",
        `Saving ${savingsRatePct}% of net income accumulates ${curToken(cumSavings)} over ${horizon} months.`,
      ],
      negative: [
        realGrowthPct <= 0
          ? `Annual raises do not beat ${inflationPct}% inflation — real purchasing power shrinks over time.`
          : `Inflation still reduces the real value of nominal raises by ${curToken(endNominal - endReal)}/mo.`,
        "Promotions are discrete events; delaying a promotion by 6 months significantly reduces cumulative savings.",
      ],
    },
    insights: {
      whatChanged: `Monthly pay grows from ${curToken(startingMonthlyNet)} to ${curToken(endNominal)} nominal (${curToken(endReal)} in today's purchasing power).`,
      whyChanged:
        promoMonths.size > 0
          ? `Annual raises (${annualRaisePct}%) combine with ${promoMonths.size} promotion step-up(s) of ${promotionBumpPct}% each.`
          : `Growth is driven solely by ${annualRaisePct}% annual raises against ${inflationPct}% inflation.`,
      biggestRisk:
        "Inflation exceeding annual appraisal percentages, creating silent real-wage erosion despite higher nominal numbers.",
      mainTradeoff:
        "Optimizing for steady internal raises versus external role moves or accelerated skill upgrades when real growth stalls.",
      sensitiveAssumptions: [
        `Inflation rate (${inflationPct}%/yr)`,
        `Annual raise (${annualRaisePct}%)`,
        `Promotions modeled (${promoMonths.size} within ${horizon}m)`,
      ],
    },
    formulaBreakdown: [
      ...yearlySnapshots.slice(0, 3),
      { label: "Real Cumulative Earnings", value: cumRealIncome, format: "currency" },
    ],
  };
}
