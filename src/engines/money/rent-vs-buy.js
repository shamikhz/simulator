import {
  roundCurrency,
  calculateMonthlyEmi,
  annualPctToMonthlyEffective,
  annualPctToMonthlyNominal,
  adjustForInflation,
} from "@/utils/math";
import { resolveHorizon, sentimentFromDelta, createMonthLabel, curToken, scurToken } from "@/engines/helpers";

/**
 * Compares renting (and investing down payment + monthly surplus) vs buying a home.
 * Distinguishes gross property value from net equity and tracks transaction costs.
 */
export function calculateRentVsBuy(inputs, options = {}) {
  const horizon = resolveHorizon(options.horizonMonths, 24);
  const {
    propertyPrice,
    downPaymentPct,
    mortgageAprPct,
    loanTenureYears,
    buyingClosingCostPct,
    annualMaintenanceAndTaxPct,
    propertyAppreciationPct,
    monthlyRent,
    annualRentIncreasePct,
    investmentReturnPct,
    inflationPct,
  } = inputs;

  const downPayment = roundCurrency(propertyPrice * (downPaymentPct / 100));
  const closingCost = roundCurrency(propertyPrice * (buyingClosingCostPct / 100));
  const loanPrincipal = Math.max(0, roundCurrency(propertyPrice - downPayment));
  const tenureMonths = Math.max(1, Math.round(loanTenureYears * 12));
  const emi = loanPrincipal > 0 ? calculateMonthlyEmi(loanPrincipal, mortgageAprPct, tenureMonths) : 0;

  const mortgageMonthlyRate = annualPctToMonthlyNominal(mortgageAprPct);
  const propAppMonthly = annualPctToMonthlyEffective(propertyAppreciationPct);
  const invMonthlyRate = annualPctToMonthlyEffective(investmentReturnPct);

  let remainingLoan = loanPrincipal;
  let propertyValue = propertyPrice;
  let currentRent = monthlyRent;

  let renterPortfolio = roundCurrency(downPayment + closingCost);
  let totalRentPaid = 0;
  let totalBuyCashOut = roundCurrency(downPayment + closingCost);
  let totalMortgageInterest = 0;
  let totalMaintCost = 0;
  let breakEvenMonth = null;

  const timeline = [];

  for (let m = 1; m <= horizon; m += 1) {
    if (m > 1 && (m - 1) % 12 === 0) {
      currentRent = currentRent * (1 + annualRentIncreasePct / 100);
    }

    let interest = 0;
    let principalPaid = 0;
    if (remainingLoan > 0 && m <= tenureMonths) {
      interest = roundCurrency(remainingLoan * mortgageMonthlyRate);
      principalPaid = Math.min(remainingLoan, roundCurrency(emi - interest));
      remainingLoan = Math.max(0, roundCurrency(remainingLoan - principalPaid));
      totalMortgageInterest = roundCurrency(totalMortgageInterest + interest);
    }

    const monthlyMaint = roundCurrency((propertyValue * (annualMaintenanceAndTaxPct / 100)) / 12);
    totalMaintCost = roundCurrency(totalMaintCost + monthlyMaint);
    const totalBuyerMonthlyCash = roundCurrency(interest + principalPaid + monthlyMaint);
    totalBuyCashOut = roundCurrency(totalBuyCashOut + totalBuyerMonthlyCash);

    propertyValue = roundCurrency(propertyValue * (1 + propAppMonthly));
    const buyerNetEquity = roundCurrency(propertyValue - remainingLoan);

    totalRentPaid = roundCurrency(totalRentPaid + currentRent);
    const monthlyCashDelta = totalBuyerMonthlyCash - currentRent;
    renterPortfolio = roundCurrency(renterPortfolio * (1 + invMonthlyRate) + monthlyCashDelta);

    if (breakEvenMonth === null && buyerNetEquity >= renterPortfolio) {
      breakEvenMonth = m;
    }

    timeline.push({
      month: m,
      label: createMonthLabel(m),
      buyerNetEquity,
      renterPortfolio,
      propertyValue,
      remainingLoan,
    });
  }

  const last = timeline[timeline.length - 1];
  const buyAdvantage = roundCurrency(last.buyerNetEquity - last.renterPortfolio);
  const realAdvantage = adjustForInflation(buyAdvantage, inflationPct, horizon);
  const buyerUnrecoverable = roundCurrency(closingCost + totalMortgageInterest + totalMaintCost);
  const downPaymentOpportunity = roundCurrency(
    (downPayment + closingCost) * (Math.pow(1 + invMonthlyRate, horizon) - 1)
  );

  return {
    valid: true,
    errors: {},
    primaryOutcome: {
      label: `${horizon}-Month Net Worth Delta (Buy vs. Rent)`,
      value: buyAdvantage,
      format: "signedCurrency",
      sublabel: `Buyer net equity (${curToken(last.buyerNetEquity)}) minus renter portfolio (${curToken(last.renterPortfolio)})`,
      sentiment: sentimentFromDelta(buyAdvantage),
    },
    secondaryMetrics: [
      {
        id: "total_rent_cost",
        label: `Total Renting Cost (${horizon}m)`,
        value: totalRentPaid,
        format: "currency",
        sentiment: "neutral",
      },
      {
        id: "total_buy_cost",
        label: `Total Ownership Cash Out`,
        value: totalBuyCashOut,
        format: "currency",
        hint: "Down payment + closing + EMIs + maintenance/tax",
        sentiment: "neutral",
      },
      {
        id: "outstanding_loan",
        label: `Outstanding Loan (${horizon}m)`,
        value: last.remainingLoan,
        format: "currency",
        hint: `Gross property value: ${curToken(last.propertyValue)}`,
        sentiment: "neutral",
      },
      {
        id: "breakeven_period",
        label: "Buy Break-Even Period",
        value: breakEvenMonth ?? 0,
        format: "months",
        hint: breakEvenMonth ? "Month net home equity overtakes renter portfolio" : "Does not overtake within modeled horizon",
        sentiment: breakEvenMonth && breakEvenMonth <= 36 ? "positive" : "warning",
      },
    ],
    comparisonOptions: {
      optionAName: "Rent & Invest Difference",
      optionBName: "Buy Property (Net Equity)",
      optionAValue: last.renterPortfolio,
      optionBValue: last.buyerNetEquity,
      delta: buyAdvantage,
      format: "currency",
      summary:
        buyAdvantage >= 0
          ? `Buying leads by ${curToken(buyAdvantage)} in net worth at month ${horizon} (equity ${curToken(last.buyerNetEquity)} on ${curToken(last.propertyValue)} property).`
          : `Renting + investing leads by ${curToken(Math.abs(buyAdvantage))} in net worth at month ${horizon}.`,
    },
    timeline,
    chartConfig: {
      type: "line",
      title: `Buyer Net Equity vs. Renter Investment Portfolio (${horizon} Months)`,
      description: `Compares net property equity (appreciated home value minus outstanding loan) against an investment portfolio funded by down payment, closing costs, and monthly cashflow spread.`,
      series: [
        { key: "buyerNetEquity", label: "Buy: Net Home Equity", colorToken: "primary", format: "currency" },
        { key: "renterPortfolio", label: "Rent: Invested Portfolio", colorToken: "secondary", format: "currency" },
      ],
      barData: [
        { name: "Rent Cost", value: totalRentPaid },
        { name: "Owner Unrecoverable", value: buyerUnrecoverable },
        { name: "Gross Property Value", value: last.propertyValue },
        { name: "Actual Net Equity", value: last.buyerNetEquity },
      ],
    },
    outcomes: {
      positive: [
        buyAdvantage >= 0
          ? `Property appreciation (${propertyAppreciationPct}%/yr) and principal paydown put buying ahead by ${curToken(buyAdvantage)}.`
          : `Renting preserves liquidity and avoids ${curToken(closingCost)} in upfront transaction costs, leading by ${curToken(Math.abs(buyAdvantage))}.`,
        `Fixed-rate EMI (${curToken(emi)}/mo) shields principal+interest from rent inflation.`,
      ],
      negative: [
        `Unrecoverable ownership costs (closing + interest + upkeep) total ${curToken(buyerUnrecoverable)} vs ${curToken(totalRentPaid)} in rent over ${horizon} months.`,
        `Foregone investment growth on down payment + closing cash totals ${curToken(downPaymentOpportunity)} over ${horizon} months.`,
      ],
    },
    insights: {
      whatChanged: `At month ${horizon}, ${buyAdvantage >= 0 ? "buying" : "renting"} leads by ${curToken(Math.abs(buyAdvantage))} (real inflation-adjusted: ${scurToken(realAdvantage)}).`,
      whyChanged: `Upfront closing costs (${curToken(closingCost)}) and early mortgage interest (${curToken(totalMortgageInterest)}) create an upfront drag that requires sustained appreciation or longer holding periods to overtake renting.`,
      biggestRisk:
        "Buying with a short holding period — transaction costs and early interest amortization can erase equity if property prices stagnate.",
      mainTradeoff:
        "Long-term housing stability and leveraged real-asset exposure versus portfolio liquidity, flexibility to relocate, and lower fixed commitments.",
      sensitiveAssumptions: [
        `Property appreciation (${propertyAppreciationPct}%/yr)`,
        `Investment return (${investmentReturnPct}%/yr)`,
        `Closing costs (${buyingClosingCostPct}%) & duration (${horizon}m)`,
      ],
    },
    formulaBreakdown: [
      { label: "Gross Property Value (End)", value: last.propertyValue, format: "currency" },
      { label: "Net Property Equity (End)", value: last.buyerNetEquity, format: "currency" },
      { label: "Down Payment Opp. Cost", value: downPaymentOpportunity, format: "currency" },
    ],
  };
}
