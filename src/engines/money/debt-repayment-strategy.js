import { roundCurrency, annualPctToMonthlyNominal } from "@/utils/math";
import { resolveHorizon, sentimentFromDelta, createMonthLabel, curToken, formatProjectedMonthYear } from "@/engines/helpers";

const MAX_SIM_MONTHS = 360;

function simulatePayoffStrategy(debtsInput, extraMonthlyPayment, strategy, horizon) {
  const debts = debtsInput
    .filter((d) => d.balance > 0)
    .map((d, idx) => ({
      order: idx + 1,
      name: d.name,
      balance: roundCurrency(d.balance),
      aprPct: d.aprPct,
      minPayment: roundCurrency(d.minPayment),
    }));

  if (debts.length === 0) {
    return {
      payoffMonths: 0,
      totalInterest: 0,
      totalPaid: 0,
      remainingAtHorizon: 0,
      monthlyBalances: Array.from({ length: horizon }, (_, idx) => ({
        month: idx + 1,
        balance: 0,
      })),
      stalled: false,
      negativeAmortization: false,
    };
  }

  let totalInterest = 0;
  let totalPaid = 0;
  let payoffMonths = 0;
  let stalled = false;
  let negativeAmortization = false;
  const startingBalance = debts.reduce((acc, d) => acc + d.balance, 0);
  const monthlyBalances = [];

  for (let m = 1; m <= MAX_SIM_MONTHS; m += 1) {
    const active = debts.filter((d) => d.balance > 0);
    if (active.length === 0) break;

    let totalMonthlyInterest = 0;
    for (const debt of active) {
      const monthlyRate = annualPctToMonthlyNominal(debt.aprPct);
      const interest = roundCurrency(debt.balance * monthlyRate);
      debt.balance = roundCurrency(debt.balance + interest);
      totalInterest = roundCurrency(totalInterest + interest);
      totalMonthlyInterest += interest;
    }

    let monthTotalPayment = 0;
    for (const debt of active) {
      const pay = Math.min(debt.balance, debt.minPayment);
      debt.balance = roundCurrency(debt.balance - pay);
      totalPaid = roundCurrency(totalPaid + pay);
      monthTotalPayment += pay;
    }

    const originalTotalMins = debts.reduce((acc, d) => acc + d.minPayment, 0);
    const totalTargetBudget = roundCurrency(originalTotalMins + extraMonthlyPayment);
    let extraPool = Math.max(0, roundCurrency(totalTargetBudget - monthTotalPayment));

    const ordered = debts
      .filter((d) => d.balance > 0)
      .sort((a, b) => {
        if (strategy === "avalanche") {
          return b.aprPct - a.aprPct || a.balance - b.balance;
        }
        if (strategy === "snowball") {
          return a.balance - b.balance || b.aprPct - a.aprPct;
        }
        // Custom order: preserves Debt 1 -> Debt 2 -> Debt 3 priority
        return a.order - b.order;
      });

    for (const debt of ordered) {
      if (extraPool <= 0) break;
      const extraApplied = Math.min(debt.balance, extraPool);
      debt.balance = roundCurrency(debt.balance - extraApplied);
      extraPool = roundCurrency(extraPool - extraApplied);
      totalPaid = roundCurrency(totalPaid + extraApplied);
      monthTotalPayment += extraApplied;
    }

    if (m === 1 && monthTotalPayment < totalMonthlyInterest) {
      negativeAmortization = true;
    }

    const totalRemaining = roundCurrency(debts.reduce((acc, d) => acc + d.balance, 0));

    if (m <= horizon) {
      monthlyBalances.push({ month: m, balance: totalRemaining });
    }

    if (totalRemaining <= 0) {
      payoffMonths = m;
      break;
    }

    if (m === MAX_SIM_MONTHS && totalRemaining > 0) {
      payoffMonths = MAX_SIM_MONTHS;
      stalled = totalRemaining >= startingBalance || monthTotalPayment <= totalMonthlyInterest;
    }
  }

  while (monthlyBalances.length < horizon) {
    monthlyBalances.push({ month: monthlyBalances.length + 1, balance: 0 });
  }

  const remainingAtHorizon = monthlyBalances[horizon - 1]?.balance ?? 0;

  return {
    payoffMonths,
    totalInterest,
    totalPaid,
    remainingAtHorizon,
    monthlyBalances,
    stalled,
    negativeAmortization,
  };
}

/**
 * Compares Debt Avalanche, Debt Snowball, and Custom Priority Order.
 * Explicitly flags insufficient minimum payments and negative amortization.
 */
export function calculateDebtRepayment(inputs, options = {}) {
  const horizon = resolveHorizon(options.horizonMonths, 24);
  const {
    debt1Balance,
    debt1AprPct,
    debt1MinPayment,
    debt2Balance,
    debt2AprPct,
    debt2MinPayment,
    debt3Balance,
    debt3AprPct,
    debt3MinPayment,
    extraMonthlyPayment,
    preferredStrategy,
  } = inputs;

  const debts = [
    { name: "Debt 1 (Priority 1)", balance: debt1Balance, aprPct: debt1AprPct, minPayment: debt1MinPayment },
    { name: "Debt 2 (Priority 2)", balance: debt2Balance, aprPct: debt2AprPct, minPayment: debt2MinPayment },
    { name: "Debt 3 (Priority 3)", balance: debt3Balance, aprPct: debt3AprPct, minPayment: debt3MinPayment },
  ];

  const initialDebt = roundCurrency(debt1Balance + debt2Balance + debt3Balance);
  const avalanche = simulatePayoffStrategy(debts, extraMonthlyPayment, "avalanche", horizon);
  const snowball = simulatePayoffStrategy(debts, extraMonthlyPayment, "snowball", horizon);
  const custom = simulatePayoffStrategy(debts, extraMonthlyPayment, "custom", horizon);

  const selected =
    preferredStrategy === "snowball" ? snowball : preferredStrategy === "custom" ? custom : avalanche;
  const strategyLabel =
    preferredStrategy === "snowball"
      ? "Snowball"
      : preferredStrategy === "custom"
        ? "Custom Order"
        : "Avalanche";

  const interestSavedByAvalanche = roundCurrency(snowball.totalInterest - avalanche.totalInterest);
  const monthsSavedByAvalanche = snowball.payoffMonths - avalanche.payoffMonths;
  const debtFreeDate = selected.stalled
    ? "Never (Neg. Amort.)"
    : formatProjectedMonthYear(selected.payoffMonths);

  const timeline = [];
  for (let i = 0; i < horizon; i += 1) {
    timeline.push({
      month: i + 1,
      label: createMonthLabel(i + 1),
      avalancheBalance: avalanche.monthlyBalances[i]?.balance ?? 0,
      snowballBalance: snowball.monthlyBalances[i]?.balance ?? 0,
      customOrderBalance: custom.monthlyBalances[i]?.balance ?? 0,
    });
  }

  return {
    valid: true,
    errors: {},
    primaryOutcome: {
      label: `${strategyLabel} Total Interest Cost`,
      value: selected.totalInterest,
      format: "currency",
      sublabel: selected.negativeAmortization || selected.stalled
        ? "Warning: Negative amortization — monthly payments are insufficient to cover interest accrued."
        : `Debt-free in ${selected.payoffMonths} months (~${debtFreeDate}); total repaid: ${curToken(selected.totalPaid)}`,
      sentiment: selected.negativeAmortization || selected.stalled ? "negative" : interestSavedByAvalanche > 0 ? "positive" : "neutral",
    },
    secondaryMetrics: [
      {
        id: "debt_free_date",
        label: "Est. Debt-Free Date",
        value: debtFreeDate,
        format: "text",
        hint: selected.stalled ? "Increase monthly payment to exceed interest accrual" : `${selected.payoffMonths} months from today`,
        sentiment: selected.stalled ? "negative" : selected.payoffMonths <= 24 ? "positive" : "warning",
      },
      {
        id: "total_repayment",
        label: "Total Amount Repaid",
        value: selected.totalPaid,
        format: "currency",
        sentiment: "neutral",
      },
      {
        id: "interest_saved",
        label: "Avalanche vs. Snowball Savings",
        value: interestSavedByAvalanche,
        format: "signedCurrency",
        sentiment: sentimentFromDelta(interestSavedByAvalanche),
      },
      {
        id: "remaining_horizon",
        label: `Balance at Month ${horizon}`,
        value: selected.remainingAtHorizon,
        format: "currency",
        sentiment: selected.remainingAtHorizon === 0 ? "positive" : "neutral",
      },
    ],
    comparisonOptions: {
      optionAName: "Snowball (Smallest First)",
      optionBName: "Avalanche (Highest APR First)",
      optionAValue: snowball.totalInterest,
      optionBValue: avalanche.totalInterest,
      delta: interestSavedByAvalanche,
      format: "currency",
      summary: `Avalanche: ${curToken(avalanche.totalInterest)} interest (${avalanche.payoffMonths}m) · Snowball: ${curToken(snowball.totalInterest)} (${snowball.payoffMonths}m) · Custom Order: ${curToken(custom.totalInterest)} (${custom.payoffMonths}m).`,
    },
    timeline,
    chartConfig: {
      type: "line",
      title: `Monthly Repayment Schedule: Avalanche vs. Snowball vs. Custom (${horizon} Months)`,
      description: `Shows total remaining principal month by month when rolling freed minimums plus ${curToken(extraMonthlyPayment)}/mo extra payment.`,
      series: [
        { key: "avalancheBalance", label: "Avalanche Balance", colorToken: "primary", format: "currency" },
        { key: "snowballBalance", label: "Snowball Balance", colorToken: "secondary", format: "currency" },
        { key: "customOrderBalance", label: "Custom Order Balance", colorToken: "warning", format: "currency" },
      ],
      barData: [
        { name: "Avalanche Interest", value: avalanche.totalInterest },
        { name: "Snowball Interest", value: snowball.totalInterest },
        { name: "Custom Interest", value: custom.totalInterest },
      ],
    },
    outcomes: {
      positive: [
        `Rolling freed minimum payments accelerates payoff to ${selected.payoffMonths} months (~${debtFreeDate}).`,
        interestSavedByAvalanche > 0
          ? `Avalanche saves ${curToken(interestSavedByAvalanche)} in total interest compared to Snowball.`
          : "Both strategies yield identical interest because the smallest balance also carries the highest APR.",
      ],
      negative: [
        selected.negativeAmortization || selected.stalled
          ? "Negative amortization detected: payments do not cover monthly interest accrual, causing balances to grow."
          : `Total interest paid across the payoff period is ${curToken(selected.totalInterest)}.`,
        "Prepayment penalties or variable credit-card APR spikes are not modeled unless included in the APR.",
      ],
    },
    insights: {
      whatChanged: `${strategyLabel} eliminates ${curToken(initialDebt)} in ${selected.payoffMonths} months (~${debtFreeDate}) with ${curToken(selected.totalPaid)} total repaid.`,
      whyChanged: `Avalanche targets the highest-APR balance first, cutting interest by ${curToken(Math.max(0, interestSavedByAvalanche))} (${monthsSavedByAvalanche} months faster than Snowball).`,
      biggestRisk:
        selected.negativeAmortization
          ? "Insufficient minimum payments — unpaid interest compounds into principal every month."
          : "Missing extra payments during an emergency or continuing to add new balances onto revolving credit lines.",
      mainTradeoff:
        "Mathematical interest minimization (Avalanche) versus faster psychological wins from closing small debts first (Snowball) or personal priority (Custom Order).",
      sensitiveAssumptions: [
        `Extra monthly budget (${curToken(extraMonthlyPayment)}/mo)`,
        "Highest-APR debt rate",
        "No new debt added during payoff",
      ],
    },
    formulaBreakdown: [
      { label: "Total Monthly Debt Budget", value: roundCurrency(debt1MinPayment + debt2MinPayment + debt3MinPayment + extraMonthlyPayment), format: "currency" },
      { label: "Avalanche Total Repaid", value: avalanche.totalPaid, format: "currency" },
      { label: "Custom Order Total Interest", value: custom.totalInterest, format: "currency" },
    ],
  };
}
