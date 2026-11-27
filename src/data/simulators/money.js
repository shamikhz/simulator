import { calculateSaveVsSpend } from "@/engines/money/save-vs-spend";
import { calculateDebtRepayment } from "@/engines/money/debt-repayment-strategy";
import { calculateEmergencyFund } from "@/engines/money/emergency-fund-planner";
import { calculateRentVsBuy } from "@/engines/money/rent-vs-buy";
import { calculateMonthlyBudget } from "@/engines/money/monthly-budget-scenario";
import { calculateEarlyLoanRepayment } from "@/engines/money/early-loan-repayment";

export const MONEY_SIMULATORS = [
  {
    id: "save-vs-spend",
    slug: "save-vs-spend",
    category: "money",
    title: "Save vs Spend Simulator",
    shortTitle: "Save vs Spend",
    tagline: "Compare spending money today against guaranteed savings vs. assumed investment compounding.",
    description:
      "Compare buying an item (cash or financed) against saving or investing that money plus monthly contributions, clearly separating guaranteed savings interest from assumed market returns.",
    featured: true,
    popular: true,
    defaultHorizon: 24,
    supportedHorizons: [3, 6, 12, 24, 36],
    inputs: [
      { key: "purchasePrice", label: "Planned Spending Amount", type: "currency", unit: "{currency}", min: 1000, max: 50000000, step: 5000, defaultValue: 150000, required: true, group: "Purchase Details", tooltip: "Upfront purchase or spending amount being evaluated." },
      { key: "monthlyContribution", label: "Additional Monthly Savings", type: "currency", unit: "{currency}/mo", min: 0, max: 5000000, step: 500, defaultValue: 3000, required: true, group: "Purchase Details", tooltip: "Extra monthly contribution added to the savings/investment path." },
      {
        key: "paymentMode",
        label: "Spending Payment Method",
        type: "select",
        unit: "",
        defaultValue: "cash",
        required: true,
        group: "Purchase Details",
        tooltip: "Choose upfront cash purchase or financed loan/EMI.",
        options: [
          { value: "cash", label: "Pay Cash Upfront" },
          { value: "financed", label: "Financed (Down Payment + EMI)" },
        ],
      },
      { key: "downPaymentPct", label: "Down Payment (if Financed)", type: "percentage", unit: "%", min: 0, max: 100, step: 5, defaultValue: 20, required: true, group: "Financing & Upkeep", visibleWhen: (i) => i.paymentMode === "financed", tooltip: "Percentage paid upfront if financed; ignored when paying cash." },
      { key: "loanAprPct", label: "Loan Interest Rate (APR)", type: "percentage", unit: "%/yr", min: 0, max: 45, step: 0.5, defaultValue: 12, required: true, group: "Financing & Upkeep", visibleWhen: (i) => i.paymentMode === "financed", tooltip: "Annual borrowing rate if financed." },
      { key: "loanTenureMonths", label: "Loan Tenure", type: "integer", unit: "mos", min: 3, max: 84, step: 3, defaultValue: 24, required: true, group: "Financing & Upkeep", visibleWhen: (i) => i.paymentMode === "financed", tooltip: "Repayment duration in months." },
      { key: "monthlyOwnershipCost", label: "Monthly Upkeep / Subscription", type: "currency", unit: "{currency}/mo", min: 0, max: 500000, step: 500, defaultValue: 2500, required: true, group: "Financing & Upkeep", tooltip: "Fuel, insurance, maintenance, or recurring fees tied to spending." },
      { key: "annualDepreciationPct", label: "Annual Asset Depreciation", type: "percentage", unit: "%/yr", min: 0, max: 80, step: 1, defaultValue: 22, required: true, group: "Returns & Macro", tooltip: "Estimated yearly drop in resale market value (set 100% if purely consumable spend)." },
      { key: "guaranteedSavingsRatePct", label: "Guaranteed Deposit / Savings Rate", type: "percentage", unit: "%/yr", min: 0, max: 15, step: 0.25, defaultValue: 6.0, required: true, group: "Returns & Macro", tooltip: "Low-risk fixed bank or treasury deposit return rate." },
      { key: "investmentReturnPct", label: "Assumed Investment Return", type: "percentage", unit: "%/yr", min: 0, max: 30, step: 0.5, defaultValue: 10, required: true, group: "Returns & Macro", tooltip: "Illustrative market investment return assumption (not guaranteed)." },
      { key: "inflationPct", label: "Annual Inflation", type: "percentage", unit: "%/yr", min: 0, max: 25, step: 0.5, defaultValue: 6, required: true, group: "Returns & Macro", tooltip: "Used to adjust wealth impact into today's purchasing power." },
    ],
    presets: {
      conservative: {
        label: "Conservative",
        description: "Steep 30% depreciation and modest 7% assumed investment yield.",
        overrides: { annualDepreciationPct: 30, investmentReturnPct: 7, monthlyOwnershipCost: 3500 },
      },
      moderate: {
        label: "Moderate",
        description: "Balanced 22% depreciation, 6% guaranteed rate, and 10% assumed return.",
        overrides: { annualDepreciationPct: 22, guaranteedSavingsRatePct: 6, investmentReturnPct: 10, monthlyOwnershipCost: 2500 },
      },
      optimistic: {
        label: "Optimistic",
        description: "Slow 12% depreciation and 12% assumed market return.",
        overrides: { annualDepreciationPct: 12, investmentReturnPct: 12, monthlyOwnershipCost: 1500 },
      },
    },
    assumptions: [
      { title: "Cashflow Parity", detail: "The saver sets aside the spending outlay, avoided monthly upkeep, plus Additional Monthly Savings." },
      { title: "Guaranteed vs. Assumed", detail: "Guaranteed Savings uses the fixed deposit rate; Investment Value uses your assumed market rate and is illustrative only." },
    ],
    excludedCosts: [
      "Capital gains taxes on investment returns or interest",
      "Time saved or income earned if the purchase is a productivity tool",
    ],
    riskFactors: [
      { title: "Market Volatility", description: "Assumed investment returns can fluctuate or turn negative over short horizons.", severity: "high" },
    ],
    limitations: [
      "Cannot quantify personal joy, health, or convenience value — compare financial opportunity cost against subjective utility.",
    ],
    methodology: {
      summary: "Compounds avoided purchase outflows plus monthly contributions at both a guaranteed savings rate and an illustrative investment rate, then compares against depreciated resale equity.",
      formulaNotes: [
        "Opportunity Cost = Illustrative Portfolio_m - (Resale Value_m - Remaining Loan_m)",
      ],
      nominalVsRealNote: "Displays nominal figures alongside inflation-adjusted purchasing power.",
    },
    educationalGuide: {
      whatItCalculates: "The real opportunity cost of spending money today versus keeping it in guaranteed savings or assumed investments.",
      whenToUse: "Before making a discretionary upgrade, buying electronics/vehicles, or committing to monthly subscriptions.",
      keyTradeoffs: [
        "Immediate utility today versus guaranteed cash safety or long-term compounding.",
      ],
      faqs: [
        { q: "Why show both Guaranteed Savings and Illustrative Investment?", a: "So you never confuse risk-free deposit yields with uncertain market return assumptions." },
      ],
    },
    calculate: calculateSaveVsSpend,
  },
  {
    id: "debt-repayment-strategy",
    slug: "debt-repayment-strategy",
    category: "money",
    title: "Debt Repayment Strategy Simulator",
    shortTitle: "Debt Repayment",
    tagline: "Compare Debt Avalanche, Debt Snowball, and Custom Priority Order with debt-free dates.",
    description:
      "Simulate month-by-month repayment across up to three debts under Avalanche (highest APR), Snowball (smallest balance), and Custom Order, handling insufficient payments and negative amortization explicitly.",
    featured: true,
    popular: true,
    defaultHorizon: 24,
    supportedHorizons: [6, 12, 24, 36],
    inputs: [
      { key: "debt1Balance", label: "Debt 1 Balance (Priority 1)", type: "currency", unit: "{currency}", min: 0, max: 50000000, step: 5000, defaultValue: 120000, required: true, group: "Debt 1 (Priority 1)", tooltip: "Outstanding balance on your highest-priority debt." },
      { key: "debt1AprPct", label: "Debt 1 Interest Rate (APR)", type: "percentage", unit: "%/yr", min: 0, max: 60, step: 0.5, defaultValue: 36, required: true, group: "Debt 1 (Priority 1)", tooltip: "Annual interest rate on Debt 1." },
      { key: "debt1MinPayment", label: "Debt 1 Minimum Payment", type: "currency", unit: "{currency}/mo", min: 0, max: 5000000, step: 500, defaultValue: 5000, required: true, group: "Debt 1 (Priority 1)", tooltip: "Required monthly minimum payment for Debt 1." },
      { key: "debt2Balance", label: "Debt 2 Balance (Priority 2)", type: "currency", unit: "{currency}", min: 0, max: 50000000, step: 5000, defaultValue: 240000, required: true, group: "Debt 2 (Priority 2)", tooltip: "Outstanding balance on second debt (0 if none)." },
      { key: "debt2AprPct", label: "Debt 2 Interest Rate (APR)", type: "percentage", unit: "%/yr", min: 0, max: 60, step: 0.5, defaultValue: 14, required: true, group: "Debt 2 (Priority 2)", tooltip: "Annual interest rate on Debt 2." },
      { key: "debt2MinPayment", label: "Debt 2 Minimum Payment", type: "currency", unit: "{currency}/mo", min: 0, max: 5000000, step: 500, defaultValue: 8000, required: true, group: "Debt 2 (Priority 2)", tooltip: "Required monthly minimum payment for Debt 2." },
      { key: "debt3Balance", label: "Debt 3 Balance (Priority 3)", type: "currency", unit: "{currency}", min: 0, max: 50000000, step: 5000, defaultValue: 50000, required: true, group: "Debt 3 (Priority 3)", tooltip: "Outstanding balance on third debt (0 if none)." },
      { key: "debt3AprPct", label: "Debt 3 Interest Rate (APR)", type: "percentage", unit: "%/yr", min: 0, max: 60, step: 0.5, defaultValue: 10, required: true, group: "Debt 3 (Priority 3)", tooltip: "Annual interest rate on Debt 3." },
      { key: "debt3MinPayment", label: "Debt 3 Minimum Payment", type: "currency", unit: "{currency}/mo", min: 0, max: 5000000, step: 500, defaultValue: 3000, required: true, group: "Debt 3 (Priority 3)", tooltip: "Required monthly minimum payment for Debt 3." },
      { key: "extraMonthlyPayment", label: "Additional Repayment Budget", type: "currency", unit: "{currency}/mo", min: 0, max: 5000000, step: 1000, defaultValue: 10000, required: true, group: "Strategy", tooltip: "Additional monthly cash applied on top of all minimum payments." },
      {
        key: "preferredStrategy",
        label: "Repayment Strategy",
        type: "select",
        unit: "",
        defaultValue: "avalanche",
        required: true,
        group: "Strategy",
        tooltip: "Choose Avalanche (highest APR), Snowball (smallest balance), or Custom Order (Debt 1 -> 2 -> 3).",
        options: [
          { value: "avalanche", label: "Debt Avalanche (Highest APR First)" },
          { value: "snowball", label: "Debt Snowball (Smallest Balance First)" },
          { value: "custom", label: "Custom Order (Debt 1 → Debt 2 → Debt 3)" },
        ],
      },
    ],
    presets: {
      conservative: {
        label: "Conservative",
        description: "Smaller extra monthly payment buffer.",
        overrides: { extraMonthlyPayment: 4000 },
      },
      moderate: {
        label: "Moderate",
        description: "Balanced extra payment rolling freed minimums.",
        overrides: { extraMonthlyPayment: 10000 },
      },
      optimistic: {
        label: "Optimistic",
        description: "Aggressive debt sprint with double extra monthly payment.",
        overrides: { extraMonthlyPayment: 20000 },
      },
    },
    assumptions: [
      { title: "Minimum Roll-Over", detail: "Once any debt reaches zero, its minimum payment automatically rolls into the next target debt." },
      { title: "Fixed APRs", detail: "Interest accrues monthly at APR / 12 with no new charges added." },
    ],
    excludedCosts: [
      "Late payment fees, GST on credit card interest, or loan foreclosure fees",
    ],
    riskFactors: [
      { title: "Negative Amortization", description: "If payments are less than monthly interest accrual, balances grow rather than shrink.", severity: "high" },
    ],
    limitations: [
      "Supports up to 3 prioritized debts; combine smaller accounts into Debt 3 if needed.",
    ],
    methodology: {
      summary: "Runs three full month-by-month deterministic amortization simulations (Avalanche, Snowball, Custom Order) and flags negative amortization if payments fall below monthly interest.",
      formulaNotes: [
        "Monthly Interest = Balance × (APR / 1200)",
        "Available Extra = Base Extra + Sum of Freed Minimums",
      ],
      nominalVsRealNote: "Outputs nominal interest, total repaid, and projected debt-free month/date.",
    },
    educationalGuide: {
      whatItCalculates: "Estimated debt-free date, total interest paid, total repayment amount, and interest saved across repayment strategies.",
      whenToUse: "When managing multiple credit cards, personal loans, or EMIs and choosing a payoff priority order.",
      keyTradeoffs: [
        "Lowest total interest paid (Avalanche) versus quick small-balance wins (Snowball) or custom creditor priorities.",
      ],
      faqs: [
        { q: "How do I use Custom Order?", a: "Put your top-priority debt in Debt 1, second in Debt 2, third in Debt 3, and select Custom Order." },
      ],
    },
    calculate: calculateDebtRepayment,
  },
  {
    id: "emergency-fund-planner",
    slug: "emergency-fund-planner",
    category: "money",
    title: "Emergency Fund Planner",
    shortTitle: "Emergency Fund",
    tagline: "Calculate your target safety reserve, current coverage months, gap, and completion date.",
    description:
      "Plan your liquid emergency fund timeline, measure inflation drag, and stress-test how an unexpected irregular expense affects your financial runway.",
    featured: false,
    popular: true,
    defaultHorizon: 12,
    supportedHorizons: [3, 6, 12, 24],
    inputs: [
      { key: "monthlyEssentialExpenses", label: "Monthly Essential Expenses", type: "currency", unit: "{currency}/mo", min: 1000, max: 5000000, step: 1000, defaultValue: 40000, required: true, group: "Target Buffer", tooltip: "Minimum monthly cost for housing, food, utilities, insurance, and EMIs." },
      { key: "targetCoverageMonths", label: "Desired Coverage Months", type: "integer", unit: "mos", min: 1, max: 24, step: 1, defaultValue: 6, required: true, group: "Target Buffer", tooltip: "Months of essential expenses you want covered." },
      { key: "currentEmergencySavings", label: "Existing Emergency Savings", type: "currency", unit: "{currency}", min: 0, max: 100000000, step: 5000, defaultValue: 80000, required: true, group: "Funding Plan", tooltip: "Existing cash in savings or liquid funds reserved for emergencies." },
      { key: "monthlyContribution", label: "Monthly Saving Capacity", type: "currency", unit: "{currency}/mo", min: 0, max: 5000000, step: 1000, defaultValue: 15000, required: true, group: "Funding Plan", tooltip: "Amount added to your emergency reserve every month." },
      { key: "annualYieldPct", label: "Liquid Account Yield (APY)", type: "percentage", unit: "%/yr", min: 0, max: 15, step: 0.25, defaultValue: 5.5, required: true, group: "Funding Plan", tooltip: "Annual interest or liquid fund yield before tax." },
      { key: "inflationPct", label: "Annual Inflation", type: "percentage", unit: "%/yr", min: 0, max: 25, step: 0.5, defaultValue: 6, required: true, group: "Stress Test", tooltip: "Inflation eroding real purchasing power of cash reserves." },
      { key: "simulatedShockAmount", label: "Optional Irregular / Shock Expense", type: "currency", unit: "{currency}", min: 0, max: 10000000, step: 5000, defaultValue: 0, required: true, group: "Stress Test", tooltip: "Optional unexpected medical, repair, or job-gap withdrawal to stress-test runway." },
      { key: "shockMonth", label: "Irregular Expense Month (0 = None)", type: "integer", unit: "mos", min: 0, max: 24, step: 1, defaultValue: 0, required: true, group: "Stress Test", visibleWhen: (i) => Number(i.simulatedShockAmount) > 0, tooltip: "Month in which the simulated shock withdrawal occurs." },
    ],
    presets: {
      conservative: {
        label: "Conservative",
        description: "9-month target buffer with a mid-year unexpected ₹40k shock.",
        overrides: { targetCoverageMonths: 9, simulatedShockAmount: 40000, shockMonth: 6, monthlyContribution: 12000 },
      },
      moderate: {
        label: "Moderate",
        description: "Standard 6-month target reserve with steady monthly savings.",
        overrides: { targetCoverageMonths: 6, simulatedShockAmount: 0, shockMonth: 0, monthlyContribution: 15000 },
      },
      optimistic: {
        label: "Optimistic",
        description: "Accelerated monthly savings reaching 6-month buffer rapidly.",
        overrides: { targetCoverageMonths: 6, simulatedShockAmount: 0, shockMonth: 0, monthlyContribution: 25000 },
      },
    },
    assumptions: [
      { title: "Immediate Liquidity", detail: "Assumes funds sit in an instant-access savings or liquid account with zero exit penalty." },
    ],
    excludedCosts: [
      "Income tax on savings account interest",
      "Lifestyle expense inflation increasing the target amount mid-year",
    ],
    riskFactors: [
      { title: "Real Yield Erosion", description: "If savings yield is below inflation, periodic contribution top-ups are required to keep real coverage intact.", severity: "medium" },
    ],
    limitations: [
      "Single irregular expense event supported per simulation run.",
    ],
    methodology: {
      summary: "Compounds monthly savings contributions at effective monthly yield, deducts any simulated irregular draw, and calculates completion date and inflation-adjusted purchasing power.",
      formulaNotes: [
        "Target Fund = Essential Monthly Expenses × Desired Coverage Months",
      ],
      nominalVsRealNote: "Charts both nominal reserve and inflation-adjusted real purchasing power.",
    },
    educationalGuide: {
      whatItCalculates: "Recommended emergency target, current coverage, remaining gap, monthly plan, and estimated completion date.",
      whenToUse: "Before taking career risks, investing aggressively in volatile assets, or taking on fixed EMIs.",
      keyTradeoffs: [
        "Opportunity cost of holding low-risk liquid cash versus resilience against forced debt or asset sales.",
      ],
      faqs: [
        { q: "How many months should I target?", a: "Salaried households with dual income often target 3–6 months; freelancers or single-earner households often target 6–12 months." },
      ],
    },
    calculate: calculateEmergencyFund,
  },
  {
    id: "rent-vs-buy",
    slug: "rent-vs-buy",
    category: "money",
    title: "Rent vs Buy Simulator",
    shortTitle: "Rent vs Buy",
    tagline: "Compare total renting cost, homeownership cost, outstanding loan, property value, and net equity.",
    description:
      "Evaluate mortgage EMIs, closing costs, maintenance, property taxes, appreciation, rent escalation, and opportunity cost of down payment across 1 to 5 years.",
    featured: true,
    popular: true,
    defaultHorizon: 24,
    supportedHorizons: [12, 24, 36, 60],
    inputs: [
      { key: "propertyPrice", label: "Property Purchase Price", type: "currency", unit: "{currency}", min: 100000, max: 500000000, step: 100000, defaultValue: 7500000, required: true, group: "Buying Scenario", tooltip: "Total purchase price of the home." },
      { key: "downPaymentPct", label: "Down Payment", type: "percentage", unit: "%", min: 5, max: 90, step: 5, defaultValue: 20, required: true, group: "Buying Scenario", tooltip: "Upfront equity paid out of pocket." },
      { key: "mortgageAprPct", label: "Home Loan Interest Rate", type: "percentage", unit: "%/yr", min: 0, max: 20, step: 0.25, defaultValue: 8.5, required: true, group: "Buying Scenario", tooltip: "Annual mortgage interest rate." },
      { key: "loanTenureYears", label: "Loan Duration", type: "integer", unit: "yrs", min: 5, max: 35, step: 1, defaultValue: 20, required: true, group: "Buying Scenario", tooltip: "Mortgage amortization length in years." },
      { key: "buyingClosingCostPct", label: "Stamp Duty & Transaction Fees", type: "percentage", unit: "%", min: 0, max: 15, step: 0.5, defaultValue: 6, required: true, group: "Buying Scenario", tooltip: "Upfront unrecoverable registration, stamp duty, and legal fees (% of price)." },
      { key: "annualMaintenanceAndTaxPct", label: "Annual Maintenance & Property Tax", type: "percentage", unit: "%/yr", min: 0, max: 5, step: 0.1, defaultValue: 1.0, required: true, group: "Buying Scenario", tooltip: "Yearly HOA/maintenance, repairs, and property tax as % of home value." },
      { key: "propertyAppreciationPct", label: "Expected Home Appreciation", type: "percentage", unit: "%/yr", min: -10, max: 20, step: 0.5, defaultValue: 5, required: true, group: "Buying Scenario", tooltip: "Expected yearly change in property market value." },
      { key: "monthlyRent", label: "Comparable Monthly Rent", type: "currency", unit: "{currency}/mo", min: 1000, max: 2000000, step: 1000, defaultValue: 28000, required: true, group: "Renting & Alternative", tooltip: "Monthly rent for an equivalent home." },
      { key: "annualRentIncreasePct", label: "Annual Rent Escalation", type: "percentage", unit: "%/yr", min: 0, max: 20, step: 0.5, defaultValue: 6, required: true, group: "Renting & Alternative", tooltip: "Yearly rent increase percentage." },
      { key: "investmentReturnPct", label: "Return on Unused Capital", type: "percentage", unit: "%/yr", min: 0, max: 25, step: 0.5, defaultValue: 10, required: true, group: "Renting & Alternative", tooltip: "Expected return if down payment, closing cash, and monthly savings are invested." },
      { key: "inflationPct", label: "Annual Inflation", type: "percentage", unit: "%/yr", min: 0, max: 20, step: 0.5, defaultValue: 6, required: true, group: "Renting & Alternative", tooltip: "Used to measure real purchasing-power difference." },
    ],
    presets: {
      conservative: {
        label: "Conservative",
        description: "Flat 2% home appreciation and higher 1.5% maintenance drag.",
        overrides: { propertyAppreciationPct: 2, annualMaintenanceAndTaxPct: 1.5, investmentReturnPct: 9 },
      },
      moderate: {
        label: "Moderate",
        description: "5% property appreciation vs 10% invested down payment.",
        overrides: { propertyAppreciationPct: 5, annualMaintenanceAndTaxPct: 1.0, investmentReturnPct: 10 },
      },
      optimistic: {
        label: "Optimistic",
        description: "Strong 9% property appreciation and 8% rent escalation.",
        overrides: { propertyAppreciationPct: 9, annualRentIncreasePct: 8, investmentReturnPct: 9 },
      },
    },
    assumptions: [
      { title: "Property Value vs. Net Equity", detail: "Net Equity equals appreciated Gross Property Value minus Remaining Loan Balance." },
      { title: "Cashflow Parity Investing", detail: "The renter invests the down payment + closing costs upfront and adds (Owner Monthly Cashflow - Rent) each month." },
    ],
    excludedCosts: [
      "Brokerage/selling fees (typically 2%–6%) if selling the home at the end of the horizon",
      "Income tax deductions on mortgage interest or capital gains tax on investments",
    ],
    riskFactors: [
      { title: "Short Holding Horizon", description: "Upfront stamp duty and closing costs typically make buying costlier over 1–3 years unless appreciation is unusually high.", severity: "high" },
    ],
    limitations: [
      "Up to 60-month (5-year) comparison; longer horizons amplify compounding appreciation and rent escalation.",
    ],
    methodology: {
      summary: "Amortizes the mortgage month by month, distinguishes gross property value from actual net equity, and compares against a renter portfolio compounding unused capital.",
      formulaNotes: [
        "Net Equity_m = Gross Property Value_m - Outstanding Loan_m",
        "Unrecoverable Buy Cost = Closing + Mortgage Interest + Maintenance/Tax",
      ],
      nominalVsRealNote: "Primary delta compares nominal net wealth and reports real inflation-adjusted delta.",
    },
    educationalGuide: {
      whatItCalculates: "Total renting vs ownership cost, outstanding loan balance, net equity, down payment opportunity cost, and break-even month.",
      whenToUse: "When evaluating whether your current rent-to-price ratio and expected stay justify locking capital into a home.",
      keyTradeoffs: [
        "Fixed housing cost stability and leveraged appreciation versus liquidity, flexibility, and zero maintenance liability.",
      ],
      faqs: [
        { q: "Why does renting often win in years 1–3?", a: "Stamp duty/closing fees (5–7%) and front-loaded mortgage interest create heavy upfront unrecoverable costs." },
      ],
    },
    calculate: calculateRentVsBuy,
  },
  {
    id: "monthly-budget-scenario",
    slug: "monthly-budget-scenario",
    category: "money",
    title: "Monthly Budget Scenario Simulator",
    shortTitle: "Monthly Budget",
    tagline: "Break down 9 expense categories, measure savings rate, and test discretionary cut scenarios.",
    description:
      "Model housing, food, transportation, utilities, entertainment, subscriptions, shopping, debt payments, and other expenses to see disposable income and spending-cut savings projections.",
    featured: false,
    popular: false,
    defaultHorizon: 12,
    supportedHorizons: [3, 6, 12, 24],
    inputs: [
      { key: "monthlyNetIncome", label: "Monthly Net Income", type: "currency", unit: "{currency}/mo", min: 1000, max: 10000000, step: 2000, defaultValue: 80000, required: true, group: "Income", tooltip: "Total monthly take-home income across salary or side earnings." },
      { key: "housing", label: "Housing (Rent / Home Maintenance)", type: "currency", unit: "{currency}/mo", min: 0, max: 5000000, step: 1000, defaultValue: 20000, required: true, group: "Essential Categories", tooltip: "Monthly rent, society fees, or housing upkeep." },
      { key: "food", label: "Food & Groceries", type: "currency", unit: "{currency}/mo", min: 0, max: 2000000, step: 500, defaultValue: 9000, required: true, group: "Essential Categories", tooltip: "Groceries, household staples, and daily meals." },
      { key: "transportation", label: "Transportation & Fuel", type: "currency", unit: "{currency}/mo", min: 0, max: 1000000, step: 500, defaultValue: 4000, required: true, group: "Essential Categories", tooltip: "Commute, fuel, cab, and transit passes." },
      { key: "utilities", label: "Utilities & Internet", type: "currency", unit: "{currency}/mo", min: 0, max: 1000000, step: 500, defaultValue: 3500, required: true, group: "Essential Categories", tooltip: "Electricity, water, phone, and broadband." },
      { key: "debtPayments", label: "Debt & EMI Payments", type: "currency", unit: "{currency}/mo", min: 0, max: 5000000, step: 1000, defaultValue: 10000, required: true, group: "Essential Categories", tooltip: "Required monthly loan or credit repayments." },
      { key: "entertainment", label: "Entertainment & Dining Out", type: "currency", unit: "{currency}/mo", min: 0, max: 2000000, step: 500, defaultValue: 5000, required: true, group: "Discretionary Categories", tooltip: "Restaurants, movies, events, and weekend outings." },
      { key: "subscriptions", label: "Subscriptions & Memberships", type: "currency", unit: "{currency}/mo", min: 0, max: 500000, step: 250, defaultValue: 2000, required: true, group: "Discretionary Categories", tooltip: "Streaming, gym, apps, and recurring memberships." },
      { key: "shopping", label: "Shopping & Personal Care", type: "currency", unit: "{currency}/mo", min: 0, max: 2000000, step: 500, defaultValue: 5500, required: true, group: "Discretionary Categories", tooltip: "Apparel, gadgets, hobbies, and discretionary purchases." },
      { key: "otherExpenses", label: "Other Expenses", type: "currency", unit: "{currency}/mo", min: 0, max: 2000000, step: 500, defaultValue: 3000, required: true, group: "Discretionary Categories", tooltip: "Miscellaneous family, gifts, or uncategorized monthly spend." },
      { key: "annualIncomeGrowthPct", label: "Annual Income Growth", type: "percentage", unit: "%/yr", min: 0, max: 50, step: 0.5, defaultValue: 7, required: true, group: "Growth & Inflation", tooltip: "Expected yearly growth in net income." },
      { key: "expenseInflationPct", label: "Annual Expense Inflation", type: "percentage", unit: "%/yr", min: 0, max: 25, step: 0.5, defaultValue: 6, required: true, group: "Growth & Inflation", tooltip: "Annual inflation applied to living categories." },
      { key: "savingsReturnPct", label: "Savings / Investment Return", type: "percentage", unit: "%/yr", min: 0, max: 25, step: 0.5, defaultValue: 8, required: true, group: "Growth & Inflation", tooltip: "Expected annual return on accumulated monthly surpluses." },
    ],
    presets: {
      conservative: {
        label: "Conservative",
        description: "Higher 8% expense inflation and flat 3% income growth.",
        overrides: { annualIncomeGrowthPct: 3, expenseInflationPct: 8, savingsReturnPct: 6 },
      },
      moderate: {
        label: "Moderate",
        description: "Balanced 9-category allocation with ~22% baseline savings rate.",
        overrides: { annualIncomeGrowthPct: 7, expenseInflationPct: 6, shopping: 5500 },
      },
      optimistic: {
        label: "Optimistic",
        description: "Trimmed discretionary spending and 10% income growth.",
        overrides: { entertainment: 3000, shopping: 3000, subscriptions: 1000, annualIncomeGrowthPct: 10 },
      },
    },
    assumptions: [
      { title: "Discretionary Trims", detail: "Reduction scenarios cut entertainment, subscriptions, shopping, and other expenses by 15% or 30%." },
    ],
    excludedCosts: [
      "Irregular annual premiums or lump-sum repairs unless averaged into monthly categories",
    ],
    riskFactors: [
      { title: "Negative Cashflow Drift", description: "When expense inflation exceeds income growth, monthly surplus shrinks silently each quarter.", severity: "medium" },
    ],
    limitations: [
      "Uses 50/30/20 as an educational benchmark, not a mandatory rule for every household.",
    ],
    methodology: {
      summary: "Sums all 9 monthly expenditure categories, computes remaining disposable income and savings rate, and compares baseline compounding against a 30% discretionary cut.",
      formulaNotes: [
        "Monthly Savings = Income - (Housing + Food + Transport + Utilities + Debt + Discretionary)",
      ],
      nominalVsRealNote: "Reports nominal monthly/annual projections alongside inflation-adjusted horizon savings.",
    },
    educationalGuide: {
      whatItCalculates: "Total expenditure across 9 categories, savings rate, category breakdown, and savings impact of cutting discretionary spend.",
      whenToUse: "When auditing monthly cash leaks, adjusting rent, or setting an automated savings target.",
      keyTradeoffs: [
        "Present lifestyle comfort versus margin of safety and long-term wealth velocity.",
      ],
      faqs: [
        { q: "Which categories are included in the 30% cut scenario?", a: "Entertainment, subscriptions, shopping, and other discretionary spending." },
      ],
    },
    calculate: calculateMonthlyBudget,
  },
  {
    id: "early-loan-repayment",
    slug: "early-loan-repayment",
    category: "money",
    title: "Early Loan Repayment Simulator",
    shortTitle: "Early Loan Payoff",
    tagline: "Compare standard EMI against monthly + lump-sum prepayments vs. investing the extra cash.",
    description:
      "Calculate original vs. revised loan completion dates, interest saved, total amount paid, and net wealth comparison including prepayment penalties and optional lump-sum payments.",
    featured: false,
    popular: false,
    defaultHorizon: 24,
    supportedHorizons: [6, 12, 24, 36],
    inputs: [
      { key: "loanPrincipal", label: "Outstanding Loan Balance", type: "currency", unit: "{currency}", min: 10000, max: 500000000, step: 25000, defaultValue: 1500000, required: true, group: "Loan Details", tooltip: "Current outstanding principal balance on your loan." },
      { key: "loanAprPct", label: "Annual Interest Rate (APR)", type: "percentage", unit: "%/yr", min: 0, max: 36, step: 0.25, defaultValue: 9.5, required: true, group: "Loan Details", tooltip: "Annual interest rate charged on the loan." },
      { key: "remainingTenureMonths", label: "Remaining Loan Tenure", type: "integer", unit: "mos", min: 6, max: 360, step: 6, defaultValue: 120, required: true, group: "Loan Details", tooltip: "Months left on the current repayment schedule." },
      { key: "extraMonthlyPrepayment", label: "Additional Monthly Payment", type: "currency", unit: "{currency}/mo", min: 0, max: 5000000, step: 1000, defaultValue: 8000, required: true, group: "Prepay & Lump Sum", tooltip: "Extra monthly cash you can either prepay into the loan or invest." },
      { key: "lumpSumPrepayment", label: "Optional Lump-Sum Prepayment", type: "currency", unit: "{currency}", min: 0, max: 50000000, step: 10000, defaultValue: 0, required: true, group: "Prepay & Lump Sum", tooltip: "Optional one-time bonus or windfall applied to loan principal (or invested in alternative)." },
      { key: "lumpSumMonth", label: "Lump-Sum Month", type: "integer", unit: "mos", min: 1, max: 120, step: 1, defaultValue: 6, required: true, group: "Prepay & Lump Sum", visibleWhen: (i) => Number(i.lumpSumPrepayment) > 0, tooltip: "Month in which the lump-sum prepayment occurs." },
      { key: "prepaymentPenaltyPct", label: "Prepayment Charges %", type: "percentage", unit: "%", min: 0, max: 10, step: 0.25, defaultValue: 0, required: true, group: "Prepay & Lump Sum", tooltip: "Fee charged by lender on extra principal prepayments." },
      { key: "alternativeInvestmentReturnPct", label: "Post-Tax Investment Return", type: "percentage", unit: "%/yr", min: 0, max: 25, step: 0.5, defaultValue: 8.5, required: true, group: "Prepay & Lump Sum", tooltip: "Expected annual after-tax return if extra cash is invested instead." },
    ],
    presets: {
      conservative: {
        label: "Conservative",
        description: "Low 6.5% post-tax investment return — prepaying loan shines.",
        overrides: { alternativeInvestmentReturnPct: 6.5, extraMonthlyPrepayment: 8000, lumpSumPrepayment: 0 },
      },
      moderate: {
        label: "Moderate",
        description: "Balanced comparison: 9.5% loan vs 8.5% post-tax investment return.",
        overrides: { alternativeInvestmentReturnPct: 8.5, extraMonthlyPrepayment: 8000, prepaymentPenaltyPct: 0 },
      },
      optimistic: {
        label: "Optimistic",
        description: "Larger monthly extra cash plus a ₹1L lump-sum prepayment in month 6.",
        overrides: { alternativeInvestmentReturnPct: 11.5, extraMonthlyPrepayment: 12000, lumpSumPrepayment: 100000, lumpSumMonth: 6 },
      },
    },
    assumptions: [
      { title: "Exact Cashflow Parity", detail: "Both paths commit the exact same monthly + lump-sum cash; penalties are deducted from the prepayment budget." },
      { title: "Post-Payoff Investing", detail: "Once the prepaid loan finishes early, freed EMI + extra cash is invested for the rest of the original tenure." },
    ],
    excludedCosts: [
      "Tax deductions lost on home-loan interest when paying down early",
    ],
    riskFactors: [
      { title: "Liquidity Lock-In", description: "Cash prepaid into a loan cannot be easily re-borrowed during an emergency.", severity: "medium" },
    ],
    limitations: [
      "Assumes fixed interest rate over the remaining loan tenure.",
    ],
    methodology: {
      summary: "Amortizes both standard and prepaid schedules with exact monthly and lump-sum cashflow parity, reporting original vs revised completion dates, total amount paid, and interest saved.",
      formulaNotes: [
        "Net Interest Saved = Standard Total Interest - Prepay Total Interest - Penalties",
      ],
      nominalVsRealNote: "Evaluates nominal interest and full-term portfolio wealth spread.",
    },
    educationalGuide: {
      whatItCalculates: "Original vs. revised completion dates, interest saved, total amount paid, and whether investing extra cash could beat your loan APR.",
      whenToUse: "Whenever you have recurring surplus cash or a bonus and an active auto, personal, education, or home loan.",
      keyTradeoffs: [
        "Risk-free guaranteed return equal to loan APR versus market volatility and higher liquidity of investments.",
      ],
      faqs: [
        { q: "What is the simple rule of thumb?", a: "Compare your loan APR (adjusted for any tax benefit) against your expected post-tax investment return." },
      ],
    },
    calculate: calculateEarlyLoanRepayment,
  },
];
