import { roundCurrency, safeDivide, adjustForInflation } from "@/utils/math";
import { resolveHorizon, sentimentFromDelta, createMonthLabel, curToken, scurToken } from "@/engines/helpers";

/**
 * Compares staying employed vs launching a full-time business over 6-36 months.
 * All business revenues are treated strictly as user assumptions, never guaranteed.
 */
export function calculateBusinessVsEmployed(inputs, options = {}) {
  const horizon = resolveHorizon(options.horizonMonths, 24);
  const {
    currentMonthlyNetSalary,
    startupCapital,
    initialSetupCost,
    monthlyFixedBurn,
    zeroRevenueMonths,
    initialMonthlyRevenue,
    monthlyRevenueGrowthPct,
    grossMarginPct,
    founderMonthlyDraw,
    inflationPct,
  } = inputs;

  let businessCash = roundCurrency(startupCapital - initialSetupCost);
  let minBusinessCash = businessCash;
  let cashZeroMonth = businessCash < 0 ? 0 : null;
  let monthlyProfitBreakEven = null;
  let cumulativeEmployedWealth = roundCurrency(startupCapital);
  let totalEmployedIncome = 0;
  let totalBusinessOperatingProfit = 0;
  let currentRevenue = initialMonthlyRevenue;

  const timeline = [];

  for (let m = 1; m <= horizon; m += 1) {
    totalEmployedIncome = roundCurrency(totalEmployedIncome + currentMonthlyNetSalary);
    const employedSurplus = roundCurrency(currentMonthlyNetSalary - founderMonthlyDraw);
    cumulativeEmployedWealth = roundCurrency(cumulativeEmployedWealth + employedSurplus);

    let revenue = 0;
    if (m > zeroRevenueMonths) {
      if (m === zeroRevenueMonths + 1) {
        currentRevenue = initialMonthlyRevenue;
      } else {
        currentRevenue = currentRevenue * (1 + monthlyRevenueGrowthPct / 100);
      }
      revenue = roundCurrency(currentRevenue);
    }

    const grossProfit = roundCurrency(revenue * (grossMarginPct / 100));
    const netBizOperating = roundCurrency(grossProfit - monthlyFixedBurn);
    totalBusinessOperatingProfit = roundCurrency(totalBusinessOperatingProfit + netBizOperating);
    const netCashChange = roundCurrency(netBizOperating - founderMonthlyDraw);

    if (monthlyProfitBreakEven === null && netBizOperating >= 0) {
      monthlyProfitBreakEven = m;
    }

    businessCash = roundCurrency(businessCash + netCashChange);

    if (businessCash < minBusinessCash) {
      minBusinessCash = businessCash;
    }
    if (cashZeroMonth === null && businessCash <= 0) {
      cashZeroMonth = m;
    }

    timeline.push({
      month: m,
      label: createMonthLabel(m),
      businessCashBalance: businessCash,
      employedNetSavings: cumulativeEmployedWealth,
      monthlyRevenue: revenue,
      monthlyOperatingProfit: netBizOperating,
    });
  }

  const netDelta = roundCurrency(businessCash - cumulativeEmployedWealth);
  const realDelta = adjustForInflation(netDelta, inflationPct, horizon);
  const initialMonthlyBurn = roundCurrency(monthlyFixedBurn + founderMonthlyDraw);
  const preRevenueRunway = safeDivide(Math.max(0, startupCapital - initialSetupCost), initialMonthlyBurn, 0);
  // Required capital = peak cash drawdown from initial capital + setup cost
  const requiredCapital = roundCurrency(Math.max(initialSetupCost, startupCapital - minBusinessCash));

  return {
    valid: true,
    errors: {},
    primaryOutcome: {
      label: `${horizon}-Month Wealth Delta (Business vs. Job)`,
      value: netDelta,
      format: "signedCurrency",
      sublabel: `Assumed business cash (${curToken(businessCash)}) minus employed cash (${curToken(cumulativeEmployedWealth)}) — revenue is unguaranteed`,
      sentiment: sentimentFromDelta(netDelta),
    },
    secondaryMetrics: [
      {
        id: "required_capital",
        label: "Peak Required Capital",
        value: requiredCapital,
        format: "currency",
        hint: "Setup cost + peak cash trough before revenue covers burn + draw",
        sentiment: startupCapital >= requiredCapital ? "positive" : "negative",
      },
      {
        id: "biz_operating_profit",
        label: `Assumed Operating Profit (${horizon}m)`,
        value: totalBusinessOperatingProfit,
        format: "signedCurrency",
        sentiment: sentimentFromDelta(totalBusinessOperatingProfit),
      },
      {
        id: "operating_breakeven",
        label: "Operating Break-Even",
        value: monthlyProfitBreakEven ?? 0,
        format: "months",
        hint: monthlyProfitBreakEven ? "Month gross profit covers monthly fixed burn" : "Not reached within horizon",
        sentiment: monthlyProfitBreakEven && monthlyProfitBreakEven <= 12 ? "positive" : "warning",
      },
      {
        id: "pre_rev_runway",
        label: "Zero-Revenue Runway",
        value: roundCurrency(preRevenueRunway),
        format: "months",
        sentiment: preRevenueRunway >= zeroRevenueMonths + 3 ? "positive" : "warning",
      },
    ],
    comparisonOptions: {
      optionAName: "Stay Employed (Cash Position)",
      optionBName: "Launch Business (Cash Position)",
      optionAValue: cumulativeEmployedWealth,
      optionBValue: businessCash,
      delta: netDelta,
      format: "currency",
      summary:
        netDelta >= 0
          ? `Assumed business cash outperforms employment by ${curToken(netDelta)} at month ${horizon} (employed income foregone: ${curToken(totalEmployedIncome)}).`
          : `Staying employed leads by ${curToken(Math.abs(netDelta))} in liquid cash at month ${horizon}.`,
    },
    timeline,
    chartConfig: {
      type: "line",
      title: `Cash Position: Business Launch vs. Employment (${horizon} Months)`,
      description: `Compares liquid business reserve after setup costs, fixed burn, and founder draw against staying employed with the same living draw.`,
      series: [
        { key: "employedNetSavings", label: "Employed Cash Position", colorToken: "secondary", format: "currency" },
        { key: "businessCashBalance", label: "Business Cash Balance", colorToken: "primary", format: "currency" },
      ],
      barData: [
        { name: "Employed Income", value: totalEmployedIncome },
        { name: "Required Capital", value: requiredCapital },
        { name: "Employed Cash", value: cumulativeEmployedWealth },
        { name: "Business Cash", value: businessCash },
      ],
    },
    outcomes: {
      positive: [
        monthlyProfitBreakEven !== null
          ? `Under assumed growth, business reaches monthly operating break-even in month ${monthlyProfitBreakEven}.`
          : "Revenue compounding reduces monthly burn across the horizon.",
        "Builds transferable business equity and uncapped revenue upside beyond liquid cash balance.",
      ],
      negative: [
        cashZeroMonth !== null
          ? `Cash reserves hit zero in month ${cashZeroMonth} (required capital: ${curToken(requiredCapital)}) — more funding or lower burn is needed.`
          : `Lowest cash point drops to ${curToken(minBusinessCash)} during early months.`,
        "Projected business revenue is an assumption only — actual sales may lag or require longer pre-revenue runway.",
      ],
    },
    insights: {
      whatChanged: `Assumed business cash ends at ${curToken(businessCash)} vs ${curToken(cumulativeEmployedWealth)} if employed (real delta: ${scurToken(realDelta)}; peak capital needed: ${curToken(requiredCapital)}).`,
      whyChanged: `After ${curToken(initialSetupCost)} setup cost and ${zeroRevenueMonths} pre-revenue month(s), modeled revenue grows at ${monthlyRevenueGrowthPct}%/mo at ${grossMarginPct}% gross margin.`,
      biggestRisk:
        cashZeroMonth !== null
          ? `Running out of cash in month ${cashZeroMonth} before revenue reaches break-even.`
          : "Assumed monthly revenue growth failing to materialize past early adopter sales.",
      mainTradeoff:
        "Steady employed salary accumulation and low downside risk versus early capital drawdown for uncertain business equity.",
      sensitiveAssumptions: [
        `Assumed monthly revenue growth (${monthlyRevenueGrowthPct}% — not guaranteed)`,
        `Pre-revenue months (${zeroRevenueMonths} mos)`,
        `Monthly fixed burn + draw (${curToken(initialMonthlyBurn)})`,
      ],
    },
    formulaBreakdown: [
      { label: "Total Employed Salary Foregone", value: totalEmployedIncome, format: "currency" },
      { label: "Lowest Cash Point (Trough)", value: minBusinessCash, format: "currency" },
      { label: "Ending Monthly Revenue (Assumed)", value: timeline[timeline.length - 1]?.monthlyRevenue ?? 0, format: "currency" },
    ],
  };
}
