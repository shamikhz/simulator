import {
  roundCurrency,
  calculateMonthlyEmi,
  annualPctToMonthlyEffective,
  annualPctToMonthlyNominal,
  adjustForInflation,
} from "@/utils/math";
import { resolveHorizon, sentimentFromDelta, createMonthLabel, curToken, scurToken } from "@/engines/helpers";

/**
 * Compares spending today against saving (guaranteed savings yield) or investing (assumed return).
 */
export function calculateSaveVsSpend(inputs, options = {}) {
  const horizon = resolveHorizon(options.horizonMonths, 24);
  const {
    purchasePrice,
    monthlyContribution,
    paymentMode,
    downPaymentPct,
    loanAprPct,
    loanTenureMonths,
    monthlyOwnershipCost,
    annualDepreciationPct,
    guaranteedSavingsRatePct,
    investmentReturnPct,
    inflationPct,
  } = inputs;

  const invMonthlyRate = annualPctToMonthlyEffective(investmentReturnPct);
  const guaranteedMonthlyRate = annualPctToMonthlyEffective(guaranteedSavingsRatePct);
  const depMonthlyRate = annualPctToMonthlyEffective(-annualDepreciationPct);

  const isFinanced = paymentMode === "financed";
  const downPayment = isFinanced ? roundCurrency(purchasePrice * (downPaymentPct / 100)) : purchasePrice;
  const financedPrincipal = isFinanced ? Math.max(0, roundCurrency(purchasePrice - downPayment)) : 0;
  const emi = isFinanced && financedPrincipal > 0
    ? calculateMonthlyEmi(financedPrincipal, loanAprPct, loanTenureMonths)
    : 0;
  const loanMonthlyRate = annualPctToMonthlyNominal(loanAprPct);

  let investedPortfolio = downPayment;
  let guaranteedSavingsBalance = downPayment;
  let assetValue = purchasePrice;
  let remainingLoan = financedPrincipal;
  let totalInterestPaid = 0;
  let totalOwnershipSpend = downPayment;

  const timeline = [];

  for (let m = 1; m <= horizon; m += 1) {
    let thisMonthLoanPayment = 0;
    if (isFinanced && remainingLoan > 0 && m <= loanTenureMonths) {
      const interest = roundCurrency(remainingLoan * loanMonthlyRate);
      const principalPaid = Math.min(remainingLoan, roundCurrency(emi - interest));
      remainingLoan = Math.max(0, roundCurrency(remainingLoan - principalPaid));
      thisMonthLoanPayment = roundCurrency(interest + principalPaid);
      totalInterestPaid = roundCurrency(totalInterestPaid + interest);
    }

    const monthlyOutflow = roundCurrency(thisMonthLoanPayment + monthlyOwnershipCost);
    totalOwnershipSpend = roundCurrency(totalOwnershipSpend + monthlyOutflow);

    const totalMonthlySaved = roundCurrency(monthlyOutflow + monthlyContribution);
    investedPortfolio = roundCurrency(investedPortfolio * (1 + invMonthlyRate) + totalMonthlySaved);
    guaranteedSavingsBalance = roundCurrency(
      guaranteedSavingsBalance * (1 + guaranteedMonthlyRate) + totalMonthlySaved
    );

    assetValue = Math.max(0, roundCurrency(assetValue * (1 + depMonthlyRate)));
    const buyerNetEquity = roundCurrency(assetValue - remainingLoan);

    timeline.push({
      month: m,
      label: createMonthLabel(m),
      saverPortfolio: investedPortfolio,
      guaranteedSavings: guaranteedSavingsBalance,
      buyerAssetEquity: buyerNetEquity,
      wealthAdvantageToSaving: roundCurrency(investedPortfolio - buyerNetEquity),
    });
  }

  const last = timeline[timeline.length - 1];
  const nominalOpportunityCost = roundCurrency(last.saverPortfolio - last.buyerAssetEquity);
  const realPurchasingPower = adjustForInflation(last.saverPortfolio, inflationPct, horizon);
  const realOpportunityCost = adjustForInflation(nominalOpportunityCost, inflationPct, horizon);
  const totalBuyCost = roundCurrency(totalOwnershipSpend);

  return {
    valid: true,
    errors: {},
    primaryOutcome: {
      label: `${horizon}-Month Opportunity Cost (Illustrative Invested vs. Spend)`,
      value: nominalOpportunityCost,
      format: "signedCurrency",
      sublabel: `Assumed invested portfolio (${curToken(last.saverPortfolio)}) vs guaranteed savings (${curToken(last.guaranteedSavings)}) & asset equity (${curToken(last.buyerAssetEquity)})`,
      sentiment: sentimentFromDelta(nominalOpportunityCost),
    },
    secondaryMetrics: [
      {
        id: "guaranteed_savings",
        label: `Guaranteed Savings (${guaranteedSavingsRatePct}%)`,
        value: last.guaranteedSavings,
        format: "currency",
        hint: "Baseline assuming fixed bank/deposit rate rather than market returns",
        sentiment: "positive",
      },
      {
        id: "saver_portfolio",
        label: `Illustrative Invested (${investmentReturnPct}%)`,
        value: last.saverPortfolio,
        format: "currency",
        hint: "Assumed return — market investments fluctuate and are not guaranteed",
        sentiment: "neutral",
      },
      {
        id: "real_purchasing_power",
        label: "Real Purchasing Power (Invested)",
        value: realPurchasingPower,
        format: "currency",
        sentiment: "neutral",
      },
      {
        id: "total_cash_out",
        label: "Total Money Spent Buying",
        value: totalBuyCost,
        format: "currency",
        sentiment: "warning",
      },
    ],
    comparisonOptions: {
      optionAName: "Guaranteed Savings Balance",
      optionBName: "Illustrative Investment Value",
      optionAValue: last.guaranteedSavings,
      optionBValue: last.saverPortfolio,
      delta: roundCurrency(last.saverPortfolio - last.guaranteedSavings),
      format: "currency",
      summary: `Spending ${curToken(totalBuyCost)} leaves ${curToken(last.buyerAssetEquity)} resale equity, while saving builds ${curToken(last.guaranteedSavings)} (guaranteed rate) or ${curToken(last.saverPortfolio)} (assumed return).`,
    },
    timeline,
    chartConfig: {
      type: "area",
      title: `Guaranteed Savings vs. Assumed Investment vs. Asset Equity (${horizon} Months)`,
      description: `Distinguishes guaranteed-rate savings (${guaranteedSavingsRatePct}%/yr) from assumed market investment returns (${investmentReturnPct}%/yr) and depreciating asset equity.`,
      series: [
        { key: "saverPortfolio", label: "Illustrative Investment", colorToken: "primary", format: "currency" },
        { key: "guaranteedSavings", label: "Guaranteed Savings", colorToken: "positive", format: "currency" },
        { key: "buyerAssetEquity", label: "Asset Resale Equity", colorToken: "secondary", format: "currency" },
      ],
      barData: [
        { name: "Money Spent", value: totalBuyCost },
        { name: "Guaranteed Savings", value: last.guaranteedSavings },
        { name: "Illustrative Invested", value: last.saverPortfolio },
      ],
    },
    outcomes: {
      positive: [
        `Deferring the purchase preserves ${curToken(last.guaranteedSavings)} even at the guaranteed ${guaranteedSavingsRatePct}% rate.`,
        `Inflation-adjusted purchasing power of the invested reserve is ${curToken(realPurchasingPower)}.`,
      ],
      negative: [
        `Purchasing loses ${curToken(purchasePrice - assetValue)} to asset depreciation plus ${curToken(totalInterestPaid)} in financing interest.`,
        `Market returns (${investmentReturnPct}%) are strictly illustrative assumptions, unlike guaranteed deposit interest (${guaranteedSavingsRatePct}%).`,
      ],
    },
    insights: {
      whatChanged: `Over ${horizon} months, saving builds ${curToken(last.guaranteedSavings)} guaranteed (or ${curToken(last.saverPortfolio)} assumed), creating a ${scurToken(nominalOpportunityCost)} opportunity cost (real: ${scurToken(realOpportunityCost)}).`,
      whyChanged: `Ongoing ownership costs (${curToken(monthlyOwnershipCost)}/mo) and ${annualDepreciationPct}% depreciation contrast with compounding contributions (${curToken(monthlyContribution)}/mo).`,
      biggestRisk:
        "Treating assumed investment returns as guaranteed when short-term market drawdowns can occur over 3–24 month horizons.",
      mainTradeoff:
        "Immediate ownership utility and convenience today versus compounding liquid financial wealth.",
      sensitiveAssumptions: [
        `Assumed investment return (${investmentReturnPct}%/yr — not guaranteed)`,
        `Guaranteed savings rate (${guaranteedSavingsRatePct}%/yr)`,
        `Monthly contribution (${curToken(monthlyContribution)}/mo)`,
      ],
    },
    formulaBreakdown: [
      { label: "Upfront Cash Outlay", value: downPayment, format: "currency" },
      { label: "Resale Asset Equity", value: last.buyerAssetEquity, format: "currency" },
      { label: "Financing Interest Paid", value: totalInterestPaid, format: "currency" },
    ],
  };
}
