import { roundCurrency, safeDivide, annualPctToMonthlyEffective, adjustForInflation } from "@/utils/math";
import { resolveHorizon, sentimentFromDelta, createMonthLabel, curToken } from "@/engines/helpers";

/**
 * Models 9-category monthly budget allocation, savings rate, and spending-reduction scenarios.
 */
export function calculateMonthlyBudget(inputs, options = {}) {
  const horizon = resolveHorizon(options.horizonMonths, 12);
  const {
    monthlyNetIncome,
    housing,
    food,
    transportation,
    utilities,
    entertainment,
    subscriptions,
    shopping,
    debtPayments,
    otherExpenses,
    annualIncomeGrowthPct,
    expenseInflationPct,
    savingsReturnPct,
  } = inputs;

  const fixedNeeds = roundCurrency(housing + food + transportation + utilities);
  const discretionaryWants = roundCurrency(entertainment + subscriptions + shopping + otherExpenses);
  const totalExpenditure = roundCurrency(fixedNeeds + discretionaryWants + debtPayments);
  const disposableSavings = roundCurrency(monthlyNetIncome - totalExpenditure);

  const savingsRatePct = safeDivide(disposableSavings, monthlyNetIncome, 0) * 100;
  const needsPct = safeDivide(fixedNeeds + debtPayments, monthlyNetIncome, 0) * 100;
  const wantsPct = safeDivide(discretionaryWants, monthlyNetIncome, 0) * 100;

  // Spending reduction scenarios: 15% and 30% cut on discretionary categories
  const monthlySavingsWith15Cut = roundCurrency(disposableSavings + discretionaryWants * 0.15);
  const monthlySavingsWith30Cut = roundCurrency(disposableSavings + discretionaryWants * 0.3);

  const monthlyInvRate = annualPctToMonthlyEffective(savingsReturnPct);
  let cumulativePortfolio = 0;
  let cumulativeCut30Portfolio = 0;
  let cumulativeIncome = 0;
  let cumulativeExpenses = 0;
  const timeline = [];

  for (let m = 1; m <= horizon; m += 1) {
    const yearIdx = Math.floor((m - 1) / 12);
    const monthIncome = roundCurrency(monthlyNetIncome * Math.pow(1 + annualIncomeGrowthPct / 100, yearIdx));
    const infMult = Math.pow(1 + expenseInflationPct / 100, (m - 1) / 12);
    const monthLivingExp = roundCurrency((fixedNeeds + discretionaryWants) * infMult);
    const monthTotalOut = roundCurrency(monthLivingExp + debtPayments);
    const monthNetSave = roundCurrency(monthIncome - monthTotalOut);

    const monthLivingExpCut30 = roundCurrency((fixedNeeds + discretionaryWants * 0.7) * infMult);
    const monthNetSaveCut30 = roundCurrency(monthIncome - monthLivingExpCut30 - debtPayments);

    cumulativeIncome = roundCurrency(cumulativeIncome + monthIncome);
    cumulativeExpenses = roundCurrency(cumulativeExpenses + monthTotalOut);
    cumulativePortfolio = roundCurrency(cumulativePortfolio * (1 + monthlyInvRate) + monthNetSave);
    cumulativeCut30Portfolio = roundCurrency(
      cumulativeCut30Portfolio * (1 + monthlyInvRate) + monthNetSaveCut30
    );

    timeline.push({
      month: m,
      label: createMonthLabel(m),
      projectedNetWorthAdded: cumulativePortfolio,
      cut30ProjectedSavings: cumulativeCut30Portfolio,
      monthlySurplus: monthNetSave,
    });
  }

  const realSavingsAdded = adjustForInflation(cumulativePortfolio, expenseInflationPct, horizon);
  const annualSavingsProj = roundCurrency(disposableSavings * 12);

  return {
    valid: true,
    errors: {},
    primaryOutcome: {
      label: "Remaining Monthly Disposable Savings",
      value: disposableSavings,
      format: "signedCurrency",
      sublabel: `Total monthly spend: ${curToken(totalExpenditure)} (${savingsRatePct.toFixed(1)}% savings rate; ${horizon}m compounded: ${curToken(cumulativePortfolio)})`,
      sentiment: disposableSavings > 0 && savingsRatePct >= 20 ? "positive" : disposableSavings > 0 ? "warning" : "negative",
    },
    secondaryMetrics: [
      {
        id: "total_expenditure",
        label: "Total Monthly Expenditure",
        value: totalExpenditure,
        format: "currency",
        sentiment: totalExpenditure <= monthlyNetIncome ? "neutral" : "negative",
      },
      {
        id: "savings_rate",
        label: "Monthly Savings Rate",
        value: savingsRatePct,
        format: "percent",
        sentiment: savingsRatePct >= 20 ? "positive" : savingsRatePct >= 10 ? "warning" : "negative",
      },
      {
        id: "annual_savings",
        label: "Projected Annual Savings",
        value: annualSavingsProj,
        format: "signedCurrency",
        sentiment: sentimentFromDelta(annualSavingsProj),
      },
      {
        id: "cut_30_monthly",
        label: "If Discretionary Cut 30%",
        value: monthlySavingsWith30Cut,
        format: "signedCurrency",
        hint: `15% discretionary cut yields ${curToken(monthlySavingsWith15Cut)}/mo`,
        sentiment: "positive",
      },
    ],
    comparisonOptions: {
      optionAName: "Current Budget (Horizon)",
      optionBName: "30% Discretionary Cut Scenario",
      optionAValue: cumulativePortfolio,
      optionBValue: cumulativeCut30Portfolio,
      delta: roundCurrency(cumulativeCut30Portfolio - cumulativePortfolio),
      format: "currency",
      summary: `Trimming discretionary categories by 30% raises ${horizon}-month accumulated savings from ${curToken(cumulativePortfolio)} to ${curToken(cumulativeCut30Portfolio)}.`,
    },
    timeline,
    chartConfig: {
      type: "area",
      title: `Cumulative Savings: Current Budget vs. 30% Discretionary Trim (${horizon} Months)`,
      description: `Compares current monthly surplus compounding at ${savingsReturnPct}%/yr against a 30% discretionary spending reduction scenario.`,
      series: [
        { key: "projectedNetWorthAdded", label: "Current Budget Savings", colorToken: "secondary", format: "currency" },
        { key: "cut30ProjectedSavings", label: "30% Discretionary Cut", colorToken: "primary", format: "currency" },
      ],
      barData: [
        { name: "Housing", value: housing },
        { name: "Food", value: food },
        { name: "Transport+Util", value: transportation + utilities },
        { name: "Debt EMI", value: debtPayments },
        { name: "Discretionary", value: discretionaryWants },
        { name: "Savings", value: Math.max(0, disposableSavings) },
      ],
    },
    outcomes: {
      positive: [
        disposableSavings >= 0
          ? `Generates ${curToken(disposableSavings)}/mo (${curToken(annualSavingsProj)}/yr) in investable savings.`
          : "Pinpoints exact category adjustments required to eliminate the monthly deficit.",
        `A 15% discretionary reduction frees an extra ${curToken(monthlySavingsWith15Cut - disposableSavings)}/mo immediately.`,
      ],
      negative: [
        disposableSavings < 0
          ? `Monthly expenses exceed income by ${curToken(Math.abs(disposableSavings))}/mo — unsustainable without cuts or higher income.`
          : `Expense inflation (${expenseInflationPct}%/yr) gradually squeezes monthly surplus unless income grows faster.`,
        "Irregular annual expenses (insurance renewals, repairs, gifts) must be averaged into monthly categories.",
      ],
    },
    insights: {
      whatChanged: `Your budget allocates ${curToken(totalExpenditure)}/mo across 9 categories, leaving ${curToken(disposableSavings)}/mo (${savingsRatePct.toFixed(1)}% savings rate; real ${horizon}m total: ${curToken(realSavingsAdded)}).`,
      whyChanged: `Essentials + debt take ${needsPct.toFixed(1)}% of income while discretionary categories (entertainment, subscriptions, shopping, other) take ${wantsPct.toFixed(1)}%.`,
      biggestRisk:
        disposableSavings < 0
          ? `Running a ${curToken(Math.abs(disposableSavings))}/mo deficit depletes reserves or forces high-interest borrowing.`
          : "Subscription and shopping creep silently eroding annual raises.",
      mainTradeoff:
        "Higher discretionary lifestyle spending today versus faster wealth accumulation and cashflow resilience.",
      sensitiveAssumptions: [
        `Housing (${curToken(housing)}/mo)`,
        `Discretionary total (${curToken(discretionaryWants)}/mo)`,
        `Expense inflation (${expenseInflationPct}%/yr)`,
      ],
    },
    formulaBreakdown: [
      { label: "Essentials (Housing/Food/Trans/Util)", value: fixedNeeds, format: "currency" },
      { label: "Discretionary (Ent/Sub/Shop/Other)", value: discretionaryWants, format: "currency" },
      { label: "Monthly Savings (15% Cut)", value: monthlySavingsWith15Cut, format: "signedCurrency" },
    ],
  };
}
