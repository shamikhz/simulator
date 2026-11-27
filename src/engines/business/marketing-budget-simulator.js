import { roundCurrency, roundTo, safeDivide } from "@/utils/math";
import { resolveHorizon, sentimentFromDelta, createMonthLabel, curToken } from "@/engines/helpers";

/**
 * Models marketing budget unit economics from CPC and conversion assumptions:
 * clicks, conversions, revenue, blended CAC, contribution after spend, and ROAS.
 * All traffic and conversion numbers are strictly user assumptions.
 */
export function calculateMarketingBudget(inputs, options = {}) {
  const horizon = resolveHorizon(options.horizonMonths, 12);
  const {
    marketingChannel = "search",
    monthlyAdSpend,
    agencyOrToolFee,
    avgCostPerClick,
    conversionRatePct,
    averageOrderValue,
    grossMarginPct,
    repeatPurchasesPerCustomer,
    adFatigueDecayPct,
  } = inputs;

  const totalMonthlySpend = roundCurrency(monthlyAdSpend + agencyOrToolFee);
  let cumSpend = 0;
  let cumRevenue = 0;
  let cumGrossContribution = 0;
  let cumNetProfit = 0;
  let totalClicks = 0;
  let totalConversions = 0;

  const timeline = [];

  for (let m = 1; m <= horizon; m += 1) {
    const efficiency = Math.pow(Math.max(0.5, 1 - adFatigueDecayPct / 100), m - 1);
    const clicks = safeDivide(monthlyAdSpend, avgCostPerClick, 0) * efficiency;
    const newCustomers = clicks * (conversionRatePct / 100);
    totalClicks += clicks;
    totalConversions += newCustomers;

    const ltvRevenuePerCustomer = averageOrderValue * repeatPurchasesPerCustomer;
    const cohortRevenue = roundCurrency(newCustomers * ltvRevenuePerCustomer);
    const grossContribution = roundCurrency(cohortRevenue * (grossMarginPct / 100));
    const netMonthProfit = roundCurrency(grossContribution - totalMonthlySpend);

    cumSpend = roundCurrency(cumSpend + totalMonthlySpend);
    cumRevenue = roundCurrency(cumRevenue + cohortRevenue);
    cumGrossContribution = roundCurrency(cumGrossContribution + grossContribution);
    cumNetProfit = roundCurrency(cumNetProfit + netMonthProfit);

    timeline.push({
      month: m,
      label: createMonthLabel(m),
      cumulativeNetProfit: cumNetProfit,
      cumulativeGrossContribution: cumGrossContribution,
      cumulativeMarketingSpend: cumSpend,
      monthlyCustomers: roundTo(newCustomers, 1),
    });
  }

  const blendedCac = safeDivide(cumSpend, totalConversions, 0);
  const customerLtvGrossProfit = roundCurrency(
    averageOrderValue * repeatPurchasesPerCustomer * (grossMarginPct / 100)
  );
  const ltvToCac = safeDivide(customerLtvGrossProfit, blendedCac, 0);
  const illustrativeRoas = safeDivide(cumRevenue, cumSpend, 0);

  // Sensitivity check: -25% vs +25% conversion rate
  const convLowRatio = 0.75;
  const convHighRatio = 1.25;
  const netContributionConvLow = roundCurrency(cumGrossContribution * convLowRatio - cumSpend);
  const netContributionConvHigh = roundCurrency(cumGrossContribution * convHighRatio - cumSpend);

  return {
    valid: true,
    errors: {},
    primaryOutcome: {
      label: `${horizon}-Month Contribution After Marketing Spend`,
      value: cumNetProfit,
      format: "signedCurrency",
      sublabel: `Assumed gross profit (${curToken(cumGrossContribution)}) minus spend (${curToken(cumSpend)}) — ${illustrativeRoas.toFixed(2)}x illustrative ROAS (${marketingChannel})`,
      sentiment: sentimentFromDelta(cumNetProfit),
    },
    secondaryMetrics: [
      {
        id: "est_clicks",
        label: `Estimated Clicks (${horizon}m)`,
        value: roundTo(totalClicks, 0),
        format: "integer",
        hint: "User assumption: Ad Spend / CPC adjusted for fatigue",
        sentiment: "neutral",
      },
      {
        id: "est_conversions",
        label: `Estimated Conversions (${horizon}m)`,
        value: roundTo(totalConversions, 0),
        format: "integer",
        hint: `At assumed ${conversionRatePct}% click-to-customer conversion`,
        sentiment: "neutral",
      },
      {
        id: "blended_cac",
        label: "Estimated Blended CAC",
        value: roundCurrency(blendedCac),
        format: "currency",
        hint: `Gross LTV/Customer: ${curToken(customerLtvGrossProfit)} (${ltvToCac.toFixed(2)}x LTV:CAC)`,
        sentiment: blendedCac <= customerLtvGrossProfit ? "positive" : "negative",
      },
      {
        id: "roas_ratio",
        label: "Illustrative ROAS",
        value: illustrativeRoas,
        format: "ratio",
        hint: `Estimated revenue: ${curToken(cumRevenue)} (assumption-driven)`,
        sentiment: illustrativeRoas >= 3 ? "positive" : illustrativeRoas >= 1.5 ? "warning" : "negative",
      },
    ],
    comparisonOptions: {
      optionAName: "Total Marketing Spend",
      optionBName: "Assumed Gross Margin Contribution",
      optionAValue: cumSpend,
      optionBValue: cumGrossContribution,
      delta: cumNetProfit,
      format: "currency",
      summary: `Assumed revenue reaches ${curToken(cumRevenue)} (${illustrativeRoas.toFixed(2)}x ROAS); sensitivity at -25%/+25% conversion yields ${curToken(netContributionConvLow)} to ${curToken(netContributionConvHigh)} net contribution.`,
    },
    timeline,
    chartConfig: {
      type: "area",
      title: `Cumulative Gross Contribution vs. Marketing Spend (${horizon} Months)`,
      description: `Compares cumulative marketing outlay (ad spend + tools/agency) against assumed gross-margin contribution from converted clicks.`,
      series: [
        { key: "cumulativeGrossContribution", label: "Gross Contribution", colorToken: "primary", format: "currency" },
        { key: "cumulativeMarketingSpend", label: "Total Marketing Spend", colorToken: "secondary", format: "currency" },
      ],
      barData: [
        { name: "-25% Conv. Net", value: netContributionConvLow },
        { name: "Base Case Net", value: cumNetProfit },
        { name: "+25% Conv. Net", value: netContributionConvHigh },
      ],
    },
    outcomes: {
      positive: [
        `At your assumed ${conversionRatePct}% conversion rate, ${Math.round(totalClicks)} clicks yield ~${Math.round(totalConversions)} customers at ${curToken(blendedCac)} CAC.`,
        `Customer gross-margin LTV (${curToken(customerLtvGrossProfit)}) delivers a ${ltvToCac.toFixed(2)}x LTV:CAC ratio.`,
      ],
      negative: [
        cumNetProfit <= 0
          ? `Assumed unit economics lose ${curToken(Math.abs(cumNetProfit))} because CAC exceeds gross margin per customer.`
          : adFatigueDecayPct > 0
            ? `Audience saturation (${adFatigueDecayPct}%/mo efficiency decay) raises effective CAC over time.`
            : "All traffic and conversion numbers are user assumptions — actual channel performance varies widely.",
      ],
    },
    insights: {
      whatChanged: `Investing ${curToken(cumSpend)} yields ${curToken(cumNetProfit)} assumed net contribution (${illustrativeRoas.toFixed(2)}x ROAS) over ${horizon} months.`,
      whyChanged: `Assumed CPC (${curToken(avgCostPerClick)}) and ${conversionRatePct}% conversion yield ${curToken(blendedCac)} blended CAC against ${curToken(customerLtvGrossProfit)} gross LTV.`,
      biggestRisk:
        `A 25% drop in conversion rate cuts net contribution from ${curToken(cumNetProfit)} to ${curToken(netContributionConvLow)}.`,
      mainTradeoff:
        "Faster top-line acquisition speed versus protecting unit payback margins as channels saturate.",
      sensitiveAssumptions: [
        `Conversion rate (${conversionRatePct}% — user assumption)`,
        `Average CPC (${curToken(avgCostPerClick)} — user assumption)`,
        `Repeat purchases (${repeatPurchasesPerCustomer}x)`,
      ],
    },
    formulaBreakdown: [
      { label: "Estimated Gross Revenue", value: cumRevenue, format: "currency" },
      { label: "Net Contribution (-25% Conv.)", value: netContributionConvLow, format: "signedCurrency" },
      { label: "Net Contribution (+25% Conv.)", value: netContributionConvHigh, format: "signedCurrency" },
    ],
  };
}
