import {
  roundCurrency,
  calculateMonthlyEmi,
  annualPctToMonthlyNominal,
  annualPctToMonthlyEffective,
} from "@/utils/math";
import { resolveHorizon, sentimentFromDelta, createMonthLabel, curToken, scurToken, formatProjectedMonthYear } from "@/engines/helpers";

/**
 * Compares standard loan amortization vs extra monthly + optional lump-sum prepayments vs investing.
 * Enforces exact monthly cashflow parity across both paths.
 */
export function calculateEarlyLoanRepayment(inputs, options = {}) {
  const horizon = resolveHorizon(options.horizonMonths, 24);
  const {
    loanPrincipal,
    loanAprPct,
    remainingTenureMonths,
    extraMonthlyPrepayment,
    lumpSumPrepayment = 0,
    lumpSumMonth = 1,
    prepaymentPenaltyPct,
    alternativeInvestmentReturnPct,
  } = inputs;

  const baseEmi = calculateMonthlyEmi(loanPrincipal, loanAprPct, remainingTenureMonths);
  const loanRate = annualPctToMonthlyNominal(loanAprPct);
  const invRate = annualPctToMonthlyEffective(alternativeInvestmentReturnPct);
  const penaltyRate = prepaymentPenaltyPct / 100;

  let stdBal = loanPrincipal;
  let stdTotalInterest = 0;
  let stdTotalPaid = 0;
  let stdMonths = 0;

  let prepayBal = loanPrincipal;
  let prepayTotalInterest = 0;
  let prepayTotalPenalty = 0;
  let prepayTotalPaid = 0;
  let prepayMonths = 0;

  let investPortfolioA = 0;
  let investPortfolioB = 0;

  const timeline = [];
  const totalSimMonths = Math.max(remainingTenureMonths, horizon);

  for (let m = 1; m <= totalSimMonths; m += 1) {
    const lumpBudgetThisMonth = lumpSumPrepayment > 0 && m === lumpSumMonth ? lumpSumPrepayment : 0;

    // Path A: Pay standard EMI + invest extraMonthlyPrepayment + lumpBudgetThisMonth
    let stdCashPaidThisMonth = 0;
    if (stdBal > 0) {
      const interest = roundCurrency(stdBal * loanRate);
      const principalPaid = Math.min(stdBal, roundCurrency(baseEmi - interest));
      stdBal = Math.max(0, roundCurrency(stdBal - principalPaid));
      stdTotalInterest = roundCurrency(stdTotalInterest + interest);
      stdCashPaidThisMonth = roundCurrency(interest + principalPaid);
      stdTotalPaid = roundCurrency(stdTotalPaid + stdCashPaidThisMonth);
      stdMonths = m;
    }
    const targetMonthlyCashflow = roundCurrency(baseEmi + extraMonthlyPrepayment + lumpBudgetThisMonth);
    const investContribA = Math.max(0, roundCurrency(targetMonthlyCashflow - stdCashPaidThisMonth));
    investPortfolioA = roundCurrency(investPortfolioA * (1 + invRate) + investContribA);

    // Path B: Allocate extraMonthlyPrepayment + lumpSum toward principal + penalty; invest leftover
    if (prepayBal > 0) {
      const interest = roundCurrency(prepayBal * loanRate);
      const scheduledPrincipal = Math.min(prepayBal, roundCurrency(baseEmi - interest));
      const afterScheduled = roundCurrency(prepayBal - scheduledPrincipal);
      const scheduledCash = roundCurrency(interest + scheduledPrincipal);

      const availableExtraCash = roundCurrency(extraMonthlyPrepayment + lumpBudgetThisMonth);
      const maxExtraPrincipalAffordable =
        penaltyRate > 0 ? roundCurrency(availableExtraCash / (1 + penaltyRate)) : availableExtraCash;
      const extraApplied = Math.min(afterScheduled, maxExtraPrincipalAffordable);
      const penalty = roundCurrency(extraApplied * penaltyRate);

      prepayTotalPenalty = roundCurrency(prepayTotalPenalty + penalty);
      prepayBal = Math.max(0, roundCurrency(afterScheduled - extraApplied));
      prepayTotalInterest = roundCurrency(prepayTotalInterest + interest);
      prepayMonths = m;

      const totalLoanAndPenaltyCash = roundCurrency(scheduledCash + extraApplied + penalty);
      prepayTotalPaid = roundCurrency(prepayTotalPaid + totalLoanAndPenaltyCash);
      const leftoverToInvest = Math.max(0, roundCurrency(targetMonthlyCashflow - totalLoanAndPenaltyCash));
      investPortfolioB = roundCurrency(investPortfolioB * (1 + invRate) + leftoverToInvest);
    } else {
      investPortfolioB = roundCurrency(investPortfolioB * (1 + invRate) + targetMonthlyCashflow);
    }

    if (m <= horizon) {
      timeline.push({
        month: m,
        label: createMonthLabel(m),
        standardBalance: stdBal,
        prepayBalance: prepayBal,
        prepayNetAdvantage: roundCurrency(investPortfolioB - prepayBal - (investPortfolioA - stdBal)),
      });
    }
  }

  const netInterestSaved = roundCurrency(stdTotalInterest - prepayTotalInterest - prepayTotalPenalty);
  const monthsSaved = Math.max(0, stdMonths - prepayMonths);
  const fullTermNetWorthDelta = roundCurrency(investPortfolioB - investPortfolioA);
  const originalCompletionDate = formatProjectedMonthYear(stdMonths);
  const revisedCompletionDate = formatProjectedMonthYear(prepayMonths);

  return {
    valid: true,
    errors: {},
    primaryOutcome: {
      label: "Net Interest & Fee Savings (Full Loan)",
      value: netInterestSaved,
      format: "signedCurrency",
      sublabel: `Revised completion: ${revisedCompletionDate} vs original ${originalCompletionDate} (${monthsSaved} mos saved); full-term edge vs investing: ${scurToken(fullTermNetWorthDelta)}`,
      sentiment: sentimentFromDelta(fullTermNetWorthDelta),
    },
    secondaryMetrics: [
      {
        id: "revised_completion",
        label: "Revised Completion Date",
        value: `${revisedCompletionDate} (${prepayMonths}m)`,
        format: "text",
        hint: `Original schedule completes ${originalCompletionDate} (${stdMonths}m)`,
        sentiment: monthsSaved > 0 ? "positive" : "neutral",
      },
      {
        id: "months_saved",
        label: "Loan Tenure Reduced By",
        value: monthsSaved,
        format: "months",
        sentiment: monthsSaved > 0 ? "positive" : "neutral",
      },
      {
        id: "total_paid_prepay",
        label: "Total Amount Paid (Prepay)",
        value: prepayTotalPaid,
        format: "currency",
        hint: `Standard schedule total paid: ${curToken(stdTotalPaid)}`,
        sentiment: "positive",
      },
      {
        id: "prepay_vs_invest",
        label: "Prepay vs. Invest Net Edge",
        value: fullTermNetWorthDelta,
        format: "signedCurrency",
        sentiment: sentimentFromDelta(fullTermNetWorthDelta),
      },
    ],
    comparisonOptions: {
      optionAName: "Standard Schedule + Invest Extra",
      optionBName: "Prepay Loan + Invest Post-Payoff",
      optionAValue: roundCurrency(investPortfolioA),
      optionBValue: roundCurrency(investPortfolioB),
      delta: fullTermNetWorthDelta,
      format: "currency",
      summary:
        fullTermNetWorthDelta >= 0
          ? `Prepaying wins by ${curToken(fullTermNetWorthDelta)} by full term because guaranteed loan savings beat net return (${alternativeInvestmentReturnPct}%).`
          : `Investing the extra cash wins by ${curToken(Math.abs(fullTermNetWorthDelta))} by full term because ${alternativeInvestmentReturnPct}% investment return beats net loan cost.`,
    },
    timeline,
    chartConfig: {
      type: "line",
      title: `Remaining Loan Principal (${horizon}-Month Window)`,
      description: `Compares remaining loan balance on the standard ${remainingTenureMonths}-month schedule versus adding ${curToken(extraMonthlyPrepayment)}/mo${lumpSumPrepayment > 0 ? ` + ${curToken(lumpSumPrepayment)} lump sum` : ""}.`,
      series: [
        { key: "standardBalance", label: "Standard Loan Balance", colorToken: "secondary", format: "currency" },
        { key: "prepayBalance", label: "Prepayment Loan Balance", colorToken: "primary", format: "currency" },
      ],
      barData: [
        { name: "Standard Interest", value: stdTotalInterest },
        { name: "Prepay Interest + Fee", value: roundCurrency(prepayTotalInterest + prepayTotalPenalty) },
      ],
    },
    outcomes: {
      positive: [
        `Finishes loan ${monthsSaved} months earlier (${revisedCompletionDate}) and saves ${curToken(netInterestSaved)} in net interest.`,
        `Guaranteed risk-free return equal to your ${loanAprPct}% borrowing rate (net of ${prepaymentPenaltyPct}% penalty).`,
      ],
      negative: [
        fullTermNetWorthDelta < 0
          ? `If investments reliably earn ${alternativeInvestmentReturnPct}% post-tax, prepaying sacrifices ${curToken(Math.abs(fullTermNetWorthDelta))} in long-term compounding.`
          : "Prepaid cash is locked into loan equity and cannot be withdrawn during an emergency.",
      ],
    },
    insights: {
      whatChanged: `Prepaying saves ${curToken(netInterestSaved)} in interest and moves payoff from ${originalCompletionDate} to ${revisedCompletionDate}.`,
      whyChanged:
        fullTermNetWorthDelta >= 0
          ? `Your loan APR (${loanAprPct}%) outweighs your alternative post-tax return (${alternativeInvestmentReturnPct}%) and ${prepaymentPenaltyPct}% fee, making debt prepayment financially superior.`
          : `Your expected post-tax investment return (${alternativeInvestmentReturnPct}%) beats the effective loan cost after factoring in ${prepaymentPenaltyPct}% prepayment penalties.`,
      biggestRisk:
        "Depleting liquid emergency cash to prepay a loan, leaving no buffer if income is interrupted.",
      mainTradeoff:
        "Guaranteed debt reduction and earlier cashflow freedom versus keeping liquid capital invested for potentially higher returns.",
      sensitiveAssumptions: [
        `Loan APR (${loanAprPct}%) vs Investment Return (${alternativeInvestmentReturnPct}%)`,
        `Extra monthly + lump-sum prepayments (${curToken(extraMonthlyPrepayment)}/mo, ${curToken(lumpSumPrepayment)} lump)`,
        `Prepayment penalty (${prepaymentPenaltyPct}%)`,
      ],
    },
    formulaBreakdown: [
      { label: "Base Monthly EMI", value: baseEmi, format: "currency" },
      { label: "Standard Total Paid", value: stdTotalPaid, format: "currency" },
      { label: "Prepayment Penalties Paid", value: prepayTotalPenalty, format: "currency" },
    ],
  };
}
