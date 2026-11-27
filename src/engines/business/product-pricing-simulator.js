import { roundCurrency, roundTo, safeDivide } from "@/utils/math";
import { resolveHorizon, sentimentFromDelta, createMonthLabel, curToken, scurToken } from "@/engines/helpers";

/**
 * Computes unit cost breakdown, gross profit, margin %, markup %, break-even units,
 * suggested margin-target prices, and elasticity-adjusted cumulative profit.
 */
export function calculateProductPricing(inputs, options = {}) {
  const horizon = resolveHorizon(options.horizonMonths, 12);
  const {
    currentUnitPrice,
    proposedUnitPrice,
    manufacturingCost,
    packagingCost,
    shippingCost,
    platformFeePct,
    marketingCostPerSale,
    taxPct,
    desiredProfitMarginPct,
    monthlyFixedCosts,
    baselineMonthlyUnits,
    priceElasticity,
    monthlyChurnOrDropPct,
  } = inputs;

  const baseVariableCost = roundCurrency(manufacturingCost + packagingCost + shippingCost);

  function computeUnitEconomics(price) {
    const platformFee = roundCurrency(price * (platformFeePct / 100));
    const taxCost = roundCurrency(price * (taxPct / 100));
    const totalCostPerUnit = roundCurrency(
      baseVariableCost + platformFee + marketingCostPerSale + taxCost
    );
    const grossProfitPerUnit = roundCurrency(price - baseVariableCost - platformFee - taxCost);
    const contributionPerUnit = roundCurrency(price - totalCostPerUnit);
    const profitMarginPct = safeDivide(contributionPerUnit, price, 0) * 100;
    const markupPct = safeDivide(contributionPerUnit, totalCostPerUnit, 0) * 100;
    return {
      totalCostPerUnit,
      grossProfitPerUnit,
      contributionPerUnit,
      profitMarginPct,
      markupPct,
    };
  }

  // Solve selling price P for target net contribution margin M%:
  // P - baseVariable - marketing - P*(platform% + tax%) = M% * P => P = (baseVariable + marketing) / (1 - platform% - tax% - M%)
  function solvePriceForTargetMargin(targetMarginPct) {
    const fixedPerUnitCost = baseVariableCost + marketingCostPerSale;
    const denominator = 1 - platformFeePct / 100 - taxPct / 100 - targetMarginPct / 100;
    if (denominator <= 0.02) return 0;
    return roundCurrency(fixedPerUnitCost / denominator);
  }

  const currentEcon = computeUnitEconomics(currentUnitPrice);
  const proposedEcon = computeUnitEconomics(proposedUnitPrice);

  const priceChangeRatio = safeDivide(proposedUnitPrice - currentUnitPrice, currentUnitPrice, 0);
  const rawVolumeFactor = Math.max(0.05, 1 + priceElasticity * priceChangeRatio);
  const proposedBaseUnits = Math.max(0, roundTo(baselineMonthlyUnits * rawVolumeFactor, 1));

  let cumCurrentProfit = 0;
  let cumProposedProfit = 0;
  const timeline = [];

  for (let m = 1; m <= horizon; m += 1) {
    const retentionFactor = Math.pow(Math.max(0, 1 - monthlyChurnOrDropPct / 100), m - 1);
    const curUnits = baselineMonthlyUnits * (0.5 + 0.5 * retentionFactor);
    const propUnits = proposedBaseUnits * (0.5 + 0.5 * retentionFactor);

    const curMonthProfit = roundCurrency(curUnits * currentEcon.contributionPerUnit - monthlyFixedCosts);
    const propMonthProfit = roundCurrency(propUnits * proposedEcon.contributionPerUnit - monthlyFixedCosts);

    cumCurrentProfit = roundCurrency(cumCurrentProfit + curMonthProfit);
    cumProposedProfit = roundCurrency(cumProposedProfit + propMonthProfit);

    timeline.push({
      month: m,
      label: createMonthLabel(m),
      currentPricingProfit: cumCurrentProfit,
      proposedPricingProfit: cumProposedProfit,
      monthlyProfitDelta: roundCurrency(propMonthProfit - curMonthProfit),
    });
  }

  const profitDelta = roundCurrency(cumProposedProfit - cumCurrentProfit);
  const breakEvenUnits =
    proposedEcon.contributionPerUnit > 0
      ? Math.ceil(safeDivide(monthlyFixedCosts, proposedEcon.contributionPerUnit, 0))
      : 0;
  const suggestedDesiredPrice = solvePriceForTargetMargin(desiredProfitMarginPct);
  const suggested35Price = solvePriceForTargetMargin(35);

  return {
    valid: true,
    errors: {},
    primaryOutcome: {
      label: `${horizon}-Month Profit Impact (Proposed vs. Current Price)`,
      value: profitDelta,
      format: "signedCurrency",
      sublabel: `Proposed price (${curToken(proposedUnitPrice)}) yields ${proposedEcon.profitMarginPct.toFixed(1)}% net margin (${proposedEcon.markupPct.toFixed(1)}% markup) vs ${curToken(currentUnitPrice)}`,
      sentiment: sentimentFromDelta(profitDelta),
    },
    secondaryMetrics: [
      {
        id: "total_unit_cost",
        label: "Total Cost / Unit (Proposed)",
        value: proposedEcon.totalCostPerUnit,
        format: "currency",
        hint: `Gross profit before marketing: ${curToken(proposedEcon.grossProfitPerUnit)}/unit`,
        sentiment: "neutral",
      },
      {
        id: "profit_margin_pct",
        label: "Net Profit Margin %",
        value: proposedEcon.profitMarginPct,
        format: "percent",
        hint: `Markup on cost: ${proposedEcon.markupPct.toFixed(1)}%`,
        sentiment:
          proposedEcon.profitMarginPct >= desiredProfitMarginPct
            ? "positive"
            : proposedEcon.profitMarginPct > 0
              ? "warning"
              : "negative",
      },
      {
        id: "suggested_price",
        label: `Suggested Price (${desiredProfitMarginPct}% Margin)`,
        value: suggestedDesiredPrice,
        format: "currency",
        hint: suggestedDesiredPrice === 0 ? "Target margin + fees + tax >= 98% (infeasible)" : "Exact price to achieve desired net margin",
        sentiment: proposedUnitPrice >= suggestedDesiredPrice && suggestedDesiredPrice > 0 ? "positive" : "warning",
      },
      {
        id: "breakeven_units",
        label: "Break-Even Units / Mo",
        value: breakEvenUnits,
        format: "integer",
        hint:
          proposedEcon.contributionPerUnit <= 0
            ? "Negative unit contribution — cannot break even"
            : `Modeled monthly volume: ${proposedBaseUnits} units`,
        sentiment: proposedEcon.contributionPerUnit > 0 && proposedBaseUnits >= breakEvenUnits ? "positive" : "negative",
      },
    ],
    comparisonOptions: {
      optionAName: "Current Price Profit",
      optionBName: "Proposed Price Profit",
      optionAValue: cumCurrentProfit,
      optionBValue: cumProposedProfit,
      delta: profitDelta,
      format: "currency",
      summary: `Proposed price earns ${curToken(proposedEcon.contributionPerUnit)}/unit net contribution (${curToken(cumProposedProfit)} over ${horizon}m) vs ${curToken(currentEcon.contributionPerUnit)}/unit at current price.`,
    },
    timeline,
    chartConfig: {
      type: "line",
      title: `Cumulative Operating Profit by Price Strategy (${horizon} Months)`,
      description: `Models cumulative net profit under current versus proposed pricing after manufacturing, packaging, shipping, platform fees, tax, and marketing per sale.`,
      series: [
        { key: "currentPricingProfit", label: "Current Price Profit", colorToken: "secondary", format: "currency" },
        { key: "proposedPricingProfit", label: "Proposed Price Profit", colorToken: "primary", format: "currency" },
      ],
      barData: [
        { name: "Total Cost / Unit", value: proposedEcon.totalCostPerUnit },
        { name: "Contribution / Unit", value: proposedEcon.contributionPerUnit },
        { name: "Proposed Price", value: proposedUnitPrice },
        { name: `Target ${desiredProfitMarginPct}% Price`, value: suggestedDesiredPrice },
      ],
    },
    outcomes: {
      positive: [
        `Contribution per unit shifts from ${curToken(currentEcon.contributionPerUnit)} to ${curToken(proposedEcon.contributionPerUnit)}.`,
        suggestedDesiredPrice > 0
          ? `To hit your ${desiredProfitMarginPct}% net margin goal, suggested selling price is ${curToken(suggestedDesiredPrice)}.`
          : "Adjust target margin or fees to compute a feasible target selling price.",
      ],
      negative: [
        proposedEcon.contributionPerUnit <= 0
          ? "Proposed price does not cover total unit cost — every sale loses money."
          : `Demand is modeled at ${proposedBaseUnits} units/mo; steeper customer pushback would erode gains.`,
        "Competitor price matching and promotional discounting are outside linear elasticity.",
      ],
    },
    insights: {
      whatChanged: `Changing price by ${(priceChangeRatio * 100).toFixed(1)}% changes ${horizon}-month profit by ${scurToken(profitDelta)} (${proposedEcon.profitMarginPct.toFixed(1)}% margin, ${proposedEcon.markupPct.toFixed(1)}% markup).`,
      whyChanged: `At price elasticity ${priceElasticity}, unit volume adjusts to ${proposedBaseUnits}/mo while total unit cost is ${curToken(proposedEcon.totalCostPerUnit)}/unit.`,
      biggestRisk:
        "True customer price sensitivity being more elastic (more negative) than modeled, causing sharper volume loss.",
      mainTradeoff:
        "Higher margin per sale with fewer units versus higher volume at thinner unit economics.",
      sensitiveAssumptions: [
        `Price elasticity (${priceElasticity})`,
        `Platform + tax fees (${platformFeePct + taxPct}%)`,
        `Marketing cost per sale (${curToken(marketingCostPerSale)})`,
      ],
    },
    formulaBreakdown: [
      { label: "Gross Profit / Unit (pre-marketing)", value: proposedEcon.grossProfitPerUnit, format: "currency" },
      { label: "Markup % (on Total Cost)", value: proposedEcon.markupPct, format: "percent" },
      { label: "Suggested Price (35% Margin)", value: suggested35Price, format: "currency" },
    ],
  };
}
