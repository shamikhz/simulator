import test from "node:test";
import assert from "node:assert/strict";
import { ALL_SIMULATORS, getSimulatorById } from "@/data/simulators/index.js";
import { getDefaultInputs, validateSimulatorInputs } from "@/lib/validation.js";
import { calculateMonthlyEmi, adjustForInflation } from "@/utils/math.js";
import { formatEngineProse } from "@/utils/format.js";
import { calculateBusinessBreakEven } from "@/engines/business/business-break-even-simulator.js";
import { calculateHiringVsOutsourcing } from "@/engines/business/hiring-vs-outsourcing.js";
import { calculateEarlyLoanRepayment } from "@/engines/money/early-loan-repayment.js";
import { calculateJobVsFreelance } from "@/engines/career/job-vs-freelancing.js";
import { calculateSaveVsSpend } from "@/engines/money/save-vs-spend.js";
import { calculateDebtRepayment } from "@/engines/money/debt-repayment-strategy.js";
import { calculateProductPricing } from "@/engines/business/product-pricing-simulator.js";
import { calculateMarketingBudget } from "@/engines/business/marketing-budget-simulator.js";
import { calculateMonthlyBudget } from "@/engines/money/monthly-budget-scenario.js";

test("Known-value verification: standard EMI formula and inflation adjustment", () => {
  const emi = calculateMonthlyEmi(100000, 12, 12);
  assert.equal(emi, 8884.88);
  assert.equal(calculateMonthlyEmi(120000, 0, 12), 10000);
  assert.equal(adjustForInflation(110000, 10, 12), 100000);
});

test("Known-value verification: Business Break-Even exact thresholds + negative margin guard", () => {
  const out = calculateBusinessBreakEven(
    {
      upfrontSetupCost: 100000,
      monthlyFixedCosts: 50000,
      monthlySecondaryRevenue: 0,
      sellingPricePerUnit: 1000,
      variableCostPerUnit: 500,
      initialMonthlyUnits: 150,
      monthlyUnitGrowthPct: 0,
    },
    { horizonMonths: 12 }
  );

  assert.equal(out.primaryOutcome.value, 100);
  assert.equal(out.secondaryMetrics.find((m) => m.id === "breakeven_rev").value, 100000);
  assert.equal(out.secondaryMetrics.find((m) => m.id === "payback_month").value, 4);

  // Zero/negative contribution margin should flag alert and return 0 break-even units cleanly
  const neg = calculateBusinessBreakEven(
    {
      upfrontSetupCost: 0,
      monthlyFixedCosts: 50000,
      monthlySecondaryRevenue: 0,
      sellingPricePerUnit: 400,
      variableCostPerUnit: 500,
      initialMonthlyUnits: 100,
      monthlyUnitGrowthPct: 0,
    },
    { horizonMonths: 12 }
  );
  assert.equal(neg.primaryOutcome.value, 0);
  assert.equal(neg.primaryOutcome.sentiment, "negative");
});

test("Debt Repayment: supports Custom Order and flags negative amortization explicitly", () => {
  const negAmort = calculateDebtRepayment(
    {
      debt1Balance: 200000,
      debt1AprPct: 36, // 6,000/mo interest
      debt1MinPayment: 2000,
      debt2Balance: 0,
      debt2AprPct: 0,
      debt2MinPayment: 0,
      debt3Balance: 0,
      debt3AprPct: 0,
      debt3MinPayment: 0,
      extraMonthlyPayment: 0,
      preferredStrategy: "custom",
    },
    { horizonMonths: 12 }
  );
  assert.equal(negAmort.primaryOutcome.sentiment, "negative");
  assert.match(negAmort.primaryOutcome.sublabel, /Negative amortization/i);
});

test("Product Pricing: computes unit cost, margin %, markup %, and target price", () => {
  const out = calculateProductPricing(
    {
      currentUnitPrice: 1000,
      proposedUnitPrice: 1000,
      manufacturingCost: 300,
      packagingCost: 50,
      shippingCost: 50,
      platformFeePct: 10,
      marketingCostPerSale: 100,
      taxPct: 10,
      desiredProfitMarginPct: 30,
      monthlyFixedCosts: 50000,
      baselineMonthlyUnits: 200,
      priceElasticity: -1,
      monthlyChurnOrDropPct: 0,
    },
    { horizonMonths: 12 }
  );
  // Total unit cost = 300+50+50 + 100(plat) + 100(mktg) + 100(tax) = 700; contribution = 300 => exact 30% margin
  assert.equal(out.secondaryMetrics.find((m) => m.id === "total_unit_cost").value, 700);
  assert.equal(out.secondaryMetrics.find((m) => m.id === "profit_margin_pct").value, 30);
  assert.equal(out.secondaryMetrics.find((m) => m.id === "suggested_price").value, 1000);
});

test("Marketing Budget: computes clicks, conversions, CAC, and ROAS from CPC assumptions", () => {
  const out = calculateMarketingBudget(
    {
      marketingChannel: "search",
      monthlyAdSpend: 10000,
      agencyOrToolFee: 0,
      avgCostPerClick: 20, // 500 clicks/mo
      conversionRatePct: 4, // 20 customers/mo
      averageOrderValue: 1000,
      repeatPurchasesPerCustomer: 1,
      grossMarginPct: 80,
      adFatigueDecayPct: 0,
    },
    { horizonMonths: 12 }
  );
  assert.equal(out.secondaryMetrics.find((m) => m.id === "est_clicks").value, 6000);
  assert.equal(out.secondaryMetrics.find((m) => m.id === "est_conversions").value, 240);
  assert.equal(out.secondaryMetrics.find((m) => m.id === "blended_cac").value, 500);
  assert.equal(out.secondaryMetrics.find((m) => m.id === "roas_ratio").value, 2);
});

test("Monthly Budget: sums 9 categories and computes 30% discretionary cut projection", () => {
  const out = calculateMonthlyBudget(
    {
      monthlyNetIncome: 100000,
      housing: 25000,
      food: 10000,
      transportation: 5000,
      utilities: 5000,
      debtPayments: 10000,
      entertainment: 10000,
      subscriptions: 2000,
      shopping: 5000,
      otherExpenses: 3000, // discretionary = 20,000; total = 75,000; disposable = 25,000
      annualIncomeGrowthPct: 0,
      expenseInflationPct: 0,
      savingsReturnPct: 0,
    },
    { horizonMonths: 12 }
  );
  assert.equal(out.primaryOutcome.value, 25000);
  assert.equal(out.secondaryMetrics.find((m) => m.id === "total_expenditure").value, 75000);
  assert.equal(out.secondaryMetrics.find((m) => m.id === "cut_30_monthly").value, 31000);
});

test("Regression: Hiring vs Outsourcing reflects trainingCost & rampUpProductivityPct", () => {
  const base = {
    employeeMonthlySalary: 65000,
    employerOverheadPct: 20,
    recruitingAndEquipmentCost: 45000,
    trainingCost: 15000,
    rampUpMonths: 3,
    rampUpProductivityPct: 25,
    weeklyWorkloadHours: 35,
    contractorHourlyRate: 1000,
    managementHourlyValue: 1000,
    monthlyManagementHoursDiff: 4,
  };

  const lowProd = calculateHiringVsOutsourcing(base, { horizonMonths: 12 });
  const highProd = calculateHiringVsOutsourcing({ ...base, rampUpProductivityPct: 100 }, { horizonMonths: 12 });

  assert.notEqual(lowProd.primaryOutcome.value, highProd.primaryOutcome.value);
  const lowHr = lowProd.secondaryMetrics.find((m) => m.id === "effective_hire_hr").value;
  const highHr = highProd.secondaryMetrics.find((m) => m.id === "effective_hire_hr").value;
  assert.ok(lowHr > highHr);
});

test("Regression: Early Loan Repayment supports lump sum and enforces cashflow parity with penalty", () => {
  const noPenalty = calculateEarlyLoanRepayment(
    {
      loanPrincipal: 500000,
      loanAprPct: 10,
      remainingTenureMonths: 36,
      extraMonthlyPrepayment: 10000,
      lumpSumPrepayment: 50000,
      lumpSumMonth: 3,
      prepaymentPenaltyPct: 0,
      alternativeInvestmentReturnPct: 8,
    },
    { horizonMonths: 24 }
  );

  const withPenalty = calculateEarlyLoanRepayment(
    {
      loanPrincipal: 500000,
      loanAprPct: 10,
      remainingTenureMonths: 36,
      extraMonthlyPrepayment: 10000,
      lumpSumPrepayment: 50000,
      lumpSumMonth: 3,
      prepaymentPenaltyPct: 3,
      alternativeInvestmentReturnPct: 8,
    },
    { horizonMonths: 24 }
  );

  assert.ok(withPenalty.primaryOutcome.value < noPenalty.primaryOutcome.value);
});

test("Regression: Job vs Freelancing uses actual ramped hours when horizon <= rampUpMonths", () => {
  const out = calculateJobVsFreelance(
    {
      monthlyGrossSalary: 80000,
      employerBenefitsValue: 10000,
      annualRaisePct: 8,
      salariedTaxPct: 15,
      hourlyRate: 2000,
      billableHoursPerWeek: 40,
      utilizationPct: 80,
      rampUpMonths: 4,
      monthlyBusinessExpenses: 0,
      selfPaidBenefitsCost: 0,
      freelanceTaxPct: 0,
      inflationPct: 6,
    },
    { horizonMonths: 3 }
  );

  const effHourly = out.secondaryMetrics.find((m) => m.id === "effective_hourly").value;
  assert.equal(effHourly, 2000);
});

test("Save vs Spend distinguishes guaranteed savings from assumed investment return and financed mode", () => {
  const defaults = getDefaultInputs(getSimulatorById("save-vs-spend").inputs);
  const cashOut = calculateSaveVsSpend({ ...defaults, paymentMode: "cash" }, { horizonMonths: 24 });
  const financedOut = calculateSaveVsSpend({ ...defaults, paymentMode: "financed" }, { horizonMonths: 24 });

  const guar = cashOut.secondaryMetrics.find((m) => m.id === "guaranteed_savings").value;
  const inv = cashOut.secondaryMetrics.find((m) => m.id === "saver_portfolio").value;
  assert.ok(inv > guar);
  assert.notEqual(cashOut.primaryOutcome.value, financedOut.primaryOutcome.value);
});

test("Backward compatibility: existing Job vs Freelancing inputs validate and calculate cleanly", () => {
  const jobSim = getSimulatorById("job-vs-freelancing");
  const legacySavedInputs = {
    monthlyGrossSalary: 95000,
    employerBenefitsValue: 10000,
    annualRaisePct: 8,
    salariedTaxPct: 15,
    hourlyRate: 1800,
    billableHoursPerWeek: 35,
    utilizationPct: 65,
    rampUpMonths: 2,
    monthlyBusinessExpenses: 6000,
    selfPaidBenefitsCost: 8000,
    freelanceTaxPct: 15,
    inflationPct: 6,
  };
  const check = validateSimulatorInputs(jobSim.inputs, legacySavedInputs);
  assert.equal(check.valid, true);
  const res = jobSim.calculate(check.normalized, { horizonMonths: 12 });
  assert.equal(res.valid, true);
});

test("Formatting check: all 18 engines resolve prose tokens cleanly in INR & USD with no NaN/undefined", () => {
  for (const sim of ALL_SIMULATORS) {
    const defaults = getDefaultInputs(sim.inputs);
    const out = sim.calculate(defaults, { horizonMonths: sim.defaultHorizon });
    const texts = [
      out.primaryOutcome.sublabel,
      out.comparisonOptions?.summary,
      ...(out.outcomes?.positive || []),
      ...(out.outcomes?.negative || []),
      out.insights?.whatChanged,
      out.insights?.whyChanged,
      out.insights?.biggestRisk,
      out.insights?.mainTradeoff,
      ...(out.insights?.sensitiveAssumptions || []),
    ].filter(Boolean);

    for (const rawText of texts) {
      const inrText = formatEngineProse(rawText, "INR");
      const usdText = formatEngineProse(rawText, "USD");
      assert.equal(inrText.includes("[["), false, `Unresolved token in ${sim.id}: ${inrText}`);
      assert.equal(usdText.includes("[["), false, `Unresolved token in ${sim.id}: ${usdText}`);
      assert.equal(/undefined|NaN|Infinity/.test(inrText), false, `Invalid literal in ${sim.id}: ${inrText}`);
    }
  }
});
