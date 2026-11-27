import { roundCurrency, roundTo, safeDivide } from "@/utils/math";
import { resolveHorizon, sentimentFromDelta, createMonthLabel, curToken } from "@/engines/helpers";

const WEEKS_PER_MONTH = 4.33;

/**
 * Models growing a side hustle alongside employment toward a target replacement income.
 */
export function calculateSideHustleGrowth(inputs, options = {}) {
  const horizon = resolveHorizon(options.horizonMonths, 24);
  const {
    weeklyHoursInvested,
    initialSetupCost,
    startingMonthlyRevenue,
    monthlyGrowthPct,
    avgRevenuePerSale,
    monthlyOperatingExpenses,
    monthlyMarketingSpend,
    reinvestmentPct,
    taxRatePct,
    targetMonthlyIncome,
  } = inputs;

  let currentRevenue = startingMonthlyRevenue;
  let cumulativeOperatingProfit = 0;
  let cumulativeOwnerTakeHome = -roundCurrency(initialSetupCost);
  let cumulativeReinvested = 0;
  let cumulativeMarketing = 0;
  let setupPaybackMonth = null;
  let targetReachedMonth = null;
  const timeline = [];

  for (let m = 1; m <= horizon; m += 1) {
    if (m > 1) {
      currentRevenue = currentRevenue * (1 + monthlyGrowthPct / 100);
    }

    const revenue = roundCurrency(currentRevenue);
    const totalMonthlyExp = roundCurrency(monthlyOperatingExpenses + monthlyMarketingSpend);
    const operatingProfit = roundCurrency(revenue - totalMonthlyExp);
    const tax = operatingProfit > 0 ? roundCurrency(operatingProfit * (taxRatePct / 100)) : 0;
    const afterTaxProfit = roundCurrency(operatingProfit - tax);
    const reinvested = afterTaxProfit > 0 ? roundCurrency(afterTaxProfit * (reinvestmentPct / 100)) : 0;
    const ownerTakeHome = roundCurrency(afterTaxProfit - reinvested);

    cumulativeOperatingProfit = roundCurrency(cumulativeOperatingProfit + operatingProfit);
    cumulativeMarketing = roundCurrency(cumulativeMarketing + monthlyMarketingSpend);
    cumulativeReinvested = roundCurrency(cumulativeReinvested + reinvested);
    cumulativeOwnerTakeHome = roundCurrency(cumulativeOwnerTakeHome + ownerTakeHome);

    if (setupPaybackMonth === null && cumulativeOwnerTakeHome >= 0) {
      setupPaybackMonth = m;
    }
    if (targetReachedMonth === null && afterTaxProfit >= targetMonthlyIncome) {
      targetReachedMonth = m;
    }

    timeline.push({
      month: m,
      label: createMonthLabel(m),
      monthlyAfterTaxProfit: afterTaxProfit,
      monthlyRevenue: revenue,
      cumulativeOwnerCash: cumulativeOwnerTakeHome,
      targetMonthlyIncome,
    });
  }

  const last = timeline[timeline.length - 1];
  const monthlyHours = weeklyHoursInvested * WEEKS_PER_MONTH;
  const endingHourlyRate = safeDivide(last.monthlyAfterTaxProfit, monthlyHours, 0);
  const totalHoursInvested = roundTo(monthlyHours * horizon, 0);
  const endingCustomersPerMonth = roundTo(safeDivide(last.monthlyRevenue, avgRevenuePerSale, 0), 1);
  const totalInvestment = roundCurrency(initialSetupCost + cumulativeMarketing + cumulativeReinvested);

  return {
    valid: true,
    errors: {},
    primaryOutcome: {
      label: `Month ${horizon} Assumed Net Side-Hustle Profit`,
      value: last.monthlyAfterTaxProfit,
      format: "currency",
      sublabel: `After-tax monthly profit vs ${curToken(targetMonthlyIncome)} goal (~${endingCustomersPerMonth} sales/mo at ${curToken(avgRevenuePerSale)}/sale)`,
      sentiment:
        last.monthlyAfterTaxProfit >= targetMonthlyIncome
          ? "positive"
          : last.monthlyAfterTaxProfit > 0
            ? "warning"
            : "negative",
    },
    secondaryMetrics: [
      {
        id: "cum_cash",
        label: `Cumulative Net Earnings (${horizon}m)`,
        value: cumulativeOwnerTakeHome,
        format: "signedCurrency",
        sentiment: sentimentFromDelta(cumulativeOwnerTakeHome),
      },
      {
        id: "breakeven_setup",
        label: "Estimated Break-Even Month",
        value: setupPaybackMonth ?? 0,
        format: "months",
        hint: setupPaybackMonth ? "Month cumulative take-home recovers setup cost" : "Setup cost not yet recovered",
        sentiment: setupPaybackMonth && setupPaybackMonth <= 12 ? "positive" : "warning",
      },
      {
        id: "total_investment",
        label: "Total Capital + Reinvested",
        value: totalInvestment,
        format: "currency",
        hint: "Setup + cumulative marketing + reinvested profit",
        sentiment: "neutral",
      },
      {
        id: "total_hours",
        label: `Time Commitment (${horizon}m)`,
        value: totalHoursInvested,
        format: "integer",
        hint: `Month ${horizon} effective pay: ${curToken(endingHourlyRate)}/hr`,
        sentiment: "neutral",
      },
    ],
    comparisonOptions: {
      optionAName: "Target Monthly Profit Goal",
      optionBName: `Month ${horizon} After-Tax Profit`,
      optionAValue: targetMonthlyIncome,
      optionBValue: last.monthlyAfterTaxProfit,
      delta: roundCurrency(last.monthlyAfterTaxProfit - targetMonthlyIncome),
      format: "currency",
      summary: `Reaches ${safeDivide(last.monthlyAfterTaxProfit, targetMonthlyIncome, 0) * 100 >= 100 ? "100%+" : (safeDivide(last.monthlyAfterTaxProfit, targetMonthlyIncome, 0) * 100).toFixed(0) + "%"} of your monthly profit target by month ${horizon} (${targetReachedMonth ? `hit in month ${targetReachedMonth}` : "not yet reached"}).`,
    },
    timeline,
    chartConfig: {
      type: "area",
      title: `Monthly After-Tax Side-Hustle Profit vs. Target (${horizon} Months)`,
      description: `Assumption-driven projection of monthly revenue (${monthlyGrowthPct}%/mo growth) and after-tax profit across ${horizon} months.`,
      series: [
        { key: "monthlyAfterTaxProfit", label: "After-Tax Monthly Profit", colorToken: "primary", format: "currency" },
        { key: "targetMonthlyIncome", label: "Target Income Line", colorToken: "secondary", format: "currency" },
      ],
      barData: [
        { name: "Starting Revenue", value: startingMonthlyRevenue },
        { name: `Month ${horizon} Revenue`, value: last.monthlyRevenue },
        { name: `Month ${horizon} Profit`, value: last.monthlyAfterTaxProfit },
      ],
    },
    outcomes: {
      positive: [
        `Effective return per hour scales to ${curToken(endingHourlyRate)}/hr by month ${horizon}.`,
        `Retains ${curToken(cumulativeReinvested)} inside the business to fund growth without touching personal income.`,
      ],
      negative: [
        `Requires ${weeklyHoursInvested} hrs/week (${totalHoursInvested} total hours) alongside your primary obligations.`,
        "All growth projections are strictly assumption-driven and rarely stay linear once personal time capacity is maxed out.",
      ],
    },
    insights: {
      whatChanged: `Monthly after-tax profit reaches ${curToken(last.monthlyAfterTaxProfit)} by month ${horizon} (${curToken(cumulativeOperatingProfit)} pre-tax operating profit total).`,
      whyChanged: `Assumed ${monthlyGrowthPct}% monthly revenue growth minus ${curToken(monthlyOperatingExpenses)}/mo fixed ops and ${curToken(monthlyMarketingSpend)}/mo marketing drives net cashflow.`,
      biggestRisk:
        "Time ceiling and burnout — hitting a revenue plateau because delivery depends entirely on your weekly hours.",
      mainTradeoff:
        "Investing nights and weekends for uncertain compounding upside versus preserving rest and full-time career focus.",
      sensitiveAssumptions: [
        `Assumed monthly growth (${monthlyGrowthPct}% — not guaranteed)`,
        `Fixed ops + marketing (${curToken(monthlyOperatingExpenses + monthlyMarketingSpend)}/mo)`,
        `Weekly hours available (${weeklyHoursInvested} hrs/wk)`,
      ],
    },
    formulaBreakdown: [
      { label: `Month ${horizon} Gross Revenue`, value: last.monthlyRevenue, format: "currency" },
      { label: `Cumulative Operating Profit`, value: cumulativeOperatingProfit, format: "signedCurrency" },
      { label: `Month ${horizon} Est. Sales / Mo`, value: endingCustomersPerMonth, format: "number" },
    ],
  };
}
