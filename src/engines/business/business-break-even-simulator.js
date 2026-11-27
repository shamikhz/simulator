import { roundCurrency, roundTo, safeDivide } from "@/utils/math";
import { resolveHorizon, sentimentFromDelta, createMonthLabel, curToken } from "@/engines/helpers";

/**
 * Models fixed & variable cost break-even units, optional secondary revenue, and profit across sales volumes.
 * Explicitly handles zero or negative contribution margins.
 */
export function calculateBusinessBreakEven(inputs, options = {}) {
  const horizon = resolveHorizon(options.horizonMonths, 24);
  const {
    upfrontSetupCost,
    monthlyFixedCosts,
    monthlySecondaryRevenue = 0,
    sellingPricePerUnit,
    variableCostPerUnit,
    initialMonthlyUnits,
    monthlyUnitGrowthPct,
  } = inputs;

  const netFixedCostsToCover = Math.max(0, roundCurrency(monthlyFixedCosts - monthlySecondaryRevenue));
  const contributionPerUnit = roundCurrency(sellingPricePerUnit - variableCostPerUnit);
  const contributionMarginPct = safeDivide(contributionPerUnit, sellingPricePerUnit, 0) * 100;
  const hasNonPositiveMargin = contributionPerUnit <= 0;

  const monthlyBreakEvenUnits = !hasNonPositiveMargin
    ? Math.ceil(safeDivide(netFixedCostsToCover, contributionPerUnit, 0))
    : 0;
  const monthlyBreakEvenRevenue = roundCurrency(monthlyBreakEvenUnits * sellingPricePerUnit);

  let cumulativeNetCash = -roundCurrency(upfrontSetupCost);
  let paybackMonth = null;
  let operatingBreakEvenMonth = null;
  let units = initialMonthlyUnits;

  const timeline = [];

  for (let m = 1; m <= horizon; m += 1) {
    if (m > 1) {
      units = units * (1 + monthlyUnitGrowthPct / 100);
    }
    const roundedUnits = roundTo(units, 1);
    const productRevenue = roundCurrency(roundedUnits * sellingPricePerUnit);
    const totalRevenue = roundCurrency(productRevenue + monthlySecondaryRevenue);
    const variableCost = roundCurrency(roundedUnits * variableCostPerUnit);
    const monthlyProfit = roundCurrency(totalRevenue - variableCost - monthlyFixedCosts);

    if (operatingBreakEvenMonth === null && monthlyProfit >= 0) {
      operatingBreakEvenMonth = m;
    }

    cumulativeNetCash = roundCurrency(cumulativeNetCash + monthlyProfit);
    if (paybackMonth === null && cumulativeNetCash >= 0) {
      paybackMonth = m;
    }

    timeline.push({
      month: m,
      label: createMonthLabel(m),
      cumulativeNetProfit: cumulativeNetCash,
      monthlyRevenue: totalRevenue,
      monthlyTotalCost: roundCurrency(monthlyFixedCosts + variableCost),
      monthlyOperatingProfit: monthlyProfit,
    });
  }

  const last = timeline[timeline.length - 1];
  const month1Profit = timeline[0]?.monthlyOperatingProfit ?? 0;

  // Profit at different sales volumes (0.5x, 1x, 1.5x, 2x expected initial units)
  const profitAtHalfVolume = roundCurrency(
    initialMonthlyUnits * 0.5 * contributionPerUnit + monthlySecondaryRevenue - monthlyFixedCosts
  );
  const profitAt150Volume = roundCurrency(
    initialMonthlyUnits * 1.5 * contributionPerUnit + monthlySecondaryRevenue - monthlyFixedCosts
  );
  const profitAtDoubleVolume = roundCurrency(
    initialMonthlyUnits * 2.0 * contributionPerUnit + monthlySecondaryRevenue - monthlyFixedCosts
  );

  return {
    valid: true,
    errors: {},
    primaryOutcome: {
      label: hasNonPositiveMargin ? "Negative / Zero Unit Margin Alert" : "Monthly Break-Even Volume",
      value: monthlyBreakEvenUnits,
      format: "integer",
      sublabel: hasNonPositiveMargin
        ? `Contribution per unit is ${curToken(contributionPerUnit)} — selling price must exceed variable cost (${curToken(variableCostPerUnit)}) to break even`
        : `Units/month (${curToken(monthlyBreakEvenRevenue)} product sales) needed to cover ${curToken(netFixedCostsToCover)} net fixed costs`,
      sentiment: hasNonPositiveMargin
        ? "negative"
        : initialMonthlyUnits >= monthlyBreakEvenUnits
          ? "positive"
          : operatingBreakEvenMonth !== null
            ? "warning"
            : "negative",
    },
    secondaryMetrics: [
      {
        id: "breakeven_rev",
        label: "Break-Even Product Revenue",
        value: monthlyBreakEvenRevenue,
        format: "currency",
        sentiment: hasNonPositiveMargin ? "negative" : "neutral",
      },
      {
        id: "month1_profit",
        label: "Expected Month 1 Profit/Loss",
        value: month1Profit,
        format: "signedCurrency",
        sentiment: sentimentFromDelta(month1Profit),
      },
      {
        id: "payback_month",
        label: "Setup Capex Payback",
        value: paybackMonth ?? 0,
        format: "months",
        hint: paybackMonth ? "Month cumulative profit recovers upfront setup cost" : "Does not pay back setup cost within horizon",
        sentiment: paybackMonth && paybackMonth <= 12 ? "positive" : "warning",
      },
      {
        id: "contrib_margin",
        label: "Contribution Margin",
        value: contributionMarginPct,
        format: "percent",
        hint: `Unit contribution: ${curToken(contributionPerUnit)}/unit`,
        sentiment: contributionMarginPct >= 40 ? "positive" : contributionMarginPct > 0 ? "warning" : "negative",
      },
    ],
    comparisonOptions: {
      optionAName: `Month ${horizon} Total Costs`,
      optionBName: `Month ${horizon} Total Revenue`,
      optionAValue: last.monthlyTotalCost,
      optionBValue: last.monthlyRevenue,
      delta: last.monthlyOperatingProfit,
      format: "currency",
      summary: `By month ${horizon}, monthly revenue reaches ${curToken(last.monthlyRevenue)} against ${curToken(last.monthlyTotalCost)} total monthly costs.`,
    },
    timeline,
    chartConfig: {
      type: "line",
      title: `Monthly Revenue vs. Total Cost (${horizon} Months)`,
      description: `Visualizes the break-even crossover where monthly revenue surpasses fixed + variable operating costs.`,
      series: [
        { key: "monthlyRevenue", label: "Monthly Revenue", colorToken: "primary", format: "currency" },
        { key: "monthlyTotalCost", label: "Total Monthly Cost", colorToken: "secondary", format: "currency" },
      ],
      barData: [
        { name: "0.5x Volume Profit", value: profitAtHalfVolume },
        { name: "1.0x Volume Profit", value: month1Profit },
        { name: "1.5x Volume Profit", value: profitAt150Volume },
        { name: "2.0x Volume Profit", value: profitAtDoubleVolume },
      ],
    },
    outcomes: {
      positive: [
        !hasNonPositiveMargin
          ? `Each unit sold contributes ${curToken(contributionPerUnit)} (${contributionMarginPct.toFixed(1)}%) toward fixed overhead.`
          : "Surfacing zero/negative unit margin early prevents scaling unprofitable sales.",
        paybackMonth !== null
          ? `Full upfront setup investment (${curToken(upfrontSetupCost)}) is paid back in month ${paybackMonth}.`
          : "Secondary revenue streams reduce the unit sales required to reach break-even.",
      ],
      negative: [
        hasNonPositiveMargin
          ? "Selling more units at a zero or negative contribution margin increases monthly losses."
          : operatingBreakEvenMonth === null
            ? `Sales volume does not reach the ${monthlyBreakEvenUnits}-unit break-even threshold within ${horizon} months.`
            : `Requires sustaining at least ${monthlyBreakEvenUnits} units/month every month to stay profitable.`,
        "Working capital timing gaps, refunds, and inventory write-offs are excluded.",
      ],
    },
    insights: {
      whatChanged: hasNonPositiveMargin
        ? `Unit margin is ${curToken(contributionPerUnit)}/unit — break-even cannot be reached until price exceeds ${curToken(variableCostPerUnit)}.`
        : `You need ${monthlyBreakEvenUnits} units/month (${curToken(monthlyBreakEvenRevenue)}) to break even operationally; cumulative profit reaches ${curToken(last.cumulativeNetProfit)} by month ${horizon}.`,
      whyChanged: `Unit margin (${curToken(contributionPerUnit)}) against ${curToken(netFixedCostsToCover)} net fixed cost sets the break-even bar, while ${monthlyUnitGrowthPct}% unit growth drives payback.`,
      biggestRisk:
        "Fixed cost creep or discounting prices below planned levels, which sharply increases required break-even units.",
      mainTradeoff:
        "Investing in lower variable cost (higher margin) via higher upfront setup/fixed costs versus staying lean with higher per-unit costs.",
      sensitiveAssumptions: [
        `Contribution margin (${curToken(contributionPerUnit)}/unit)`,
        `Monthly fixed overhead (${curToken(monthlyFixedCosts)})`,
        `Unit growth rate (${monthlyUnitGrowthPct}%/mo)`,
      ],
    },
    formulaBreakdown: [
      { label: "Unit Contribution Margin", value: contributionPerUnit, format: "currency" },
      { label: "Profit at 1.5x Initial Sales", value: profitAt150Volume, format: "signedCurrency" },
      { label: "Profit at 2.0x Initial Sales", value: profitAtDoubleVolume, format: "signedCurrency" },
    ],
  };
}
