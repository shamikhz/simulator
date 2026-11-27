import { calculateBusinessVsEmployed } from "@/engines/business/start-business-vs-employed";
import { calculateProductPricing } from "@/engines/business/product-pricing-simulator";
import { calculateBusinessBreakEven } from "@/engines/business/business-break-even-simulator";
import { calculateHiringVsOutsourcing } from "@/engines/business/hiring-vs-outsourcing";
import { calculateMarketingBudget } from "@/engines/business/marketing-budget-simulator";
import { calculateSideHustleGrowth } from "@/engines/business/side-hustle-growth-simulator";

export const BUSINESS_SIMULATORS = [
  {
    id: "start-business-vs-employed",
    slug: "start-business-vs-employed",
    category: "business",
    title: "Start a Business vs Stay Employed Simulator",
    shortTitle: "Business vs Employed",
    tagline: "Stress-test startup capital, burn rate, zero-revenue months, and break-even against keeping your salary.",
    description:
      "Simulate launching a full-time venture versus staying employed over 6 to 36 months, tracking peak capital needed, operating profit, pre-revenue runway, and break-even. Assumed revenue is never guaranteed.",
    featured: true,
    popular: true,
    defaultHorizon: 24,
    supportedHorizons: [6, 12, 24, 36],
    inputs: [
      { key: "currentMonthlyNetSalary", label: "Current Net Monthly Salary", type: "currency", unit: "{currency}/mo", min: 0, max: 10000000, step: 5000, defaultValue: 90000, required: true, group: "Employed Baseline", tooltip: "Monthly take-home salary you give up to launch full-time." },
      { key: "startupCapital", label: "Available Savings / Seed Capital", type: "currency", unit: "{currency}", min: 0, max: 100000000, step: 25000, defaultValue: 1000000, required: true, group: "Capital & Burn", tooltip: "Total personal/seed cash available for setup and runway." },
      { key: "initialSetupCost", label: "Initial Investment & Launch Costs", type: "currency", unit: "{currency}", min: 0, max: 50000000, step: 10000, defaultValue: 150000, required: true, group: "Capital & Burn", tooltip: "Upfront incorporation, equipment, inventory, or MVP launch outlay." },
      { key: "monthlyFixedBurn", label: "Monthly Business Expenses", type: "currency", unit: "{currency}/mo", min: 0, max: 50000000, step: 2000, defaultValue: 45000, required: true, group: "Capital & Burn", tooltip: "Recurring rent, software, payroll, and fixed operating expenses." },
      { key: "founderMonthlyDraw", label: "Personal Monthly Expenses", type: "currency", unit: "{currency}/mo", min: 0, max: 5000000, step: 2000, defaultValue: 40000, required: true, group: "Capital & Burn", tooltip: "Monthly cash needed for your personal living expenses (applied identically to both paths)." },
      { key: "zeroRevenueMonths", label: "Pre-Revenue Launch Months", type: "integer", unit: "mos", min: 0, max: 18, step: 1, defaultValue: 3, required: true, group: "Assumed Revenue (Not Guaranteed)", tooltip: "Initial months generating zero revenue while building and selling." },
      { key: "initialMonthlyRevenue", label: "Assumed Initial Monthly Revenue", type: "currency", unit: "{currency}/mo", min: 0, max: 50000000, step: 5000, defaultValue: 60000, required: true, group: "Assumed Revenue (Not Guaranteed)", tooltip: "Assumed monthly revenue in the first active sales month (not guaranteed)." },
      { key: "monthlyRevenueGrowthPct", label: "Assumed Monthly Revenue Growth", type: "percentage", unit: "%/mo", min: -20, max: 50, step: 1, defaultValue: 12, required: true, group: "Assumed Revenue (Not Guaranteed)", tooltip: "Compounding monthly revenue growth rate assumption after launch." },
      { key: "grossMarginPct", label: "Gross Margin %", type: "percentage", unit: "%", min: 1, max: 100, step: 1, defaultValue: 70, required: true, group: "Assumed Revenue (Not Guaranteed)", tooltip: "Percentage of revenue retained after direct cost of goods/delivery." },
      { key: "inflationPct", label: "Annual Inflation", type: "percentage", unit: "%/yr", min: 0, max: 25, step: 0.5, defaultValue: 6, required: true, group: "Assumed Revenue (Not Guaranteed)", tooltip: "Used to express wealth comparison in real purchasing power." },
    ],
    presets: {
      conservative: {
        label: "Conservative",
        description: "5 pre-revenue months and slower 6% monthly revenue growth.",
        overrides: { zeroRevenueMonths: 5, monthlyRevenueGrowthPct: 6, initialMonthlyRevenue: 40000 },
      },
      moderate: {
        label: "Moderate",
        description: "3-month launch phase and 12% assumed monthly growth.",
        overrides: { zeroRevenueMonths: 3, monthlyRevenueGrowthPct: 12, initialMonthlyRevenue: 60000 },
      },
      optimistic: {
        label: "Optimistic",
        description: "Fast 1-month launch and 18% assumed monthly growth.",
        overrides: { zeroRevenueMonths: 1, monthlyRevenueGrowthPct: 18, initialMonthlyRevenue: 90000 },
      },
    },
    assumptions: [
      { title: "Equal Living Draw", detail: "Both paths deduct the same personal monthly expenses so cash comparison reflects true opportunity cost." },
      { title: "Unguaranteed Revenue", detail: "Projected revenue is purely user-assumed to test runway and break-even sensitivity." },
    ],
    excludedCosts: [
      "Corporate income tax on business profits and working-capital receivable delays",
      "Illiquid business equity valuation at horizon end (compares liquid cash only)",
    ],
    riskFactors: [
      { title: "Cash Trough Exhaustion", description: "Running out of cash before operating break-even forces premature closure or expensive debt.", severity: "high" },
    ],
    limitations: [
      "Compounding monthly growth rates eventually hit market ceilings not modeled automatically.",
    ],
    methodology: {
      summary: "Tracks business cash balance after setup, fixed burn, living draw, and gross profit against cumulative salaried savings, calculating peak required capital and operating break-even.",
      formulaNotes: [
        "Net Cash Change_m = (Revenue_m × GrossMargin%) - FixedBurn - PersonalExpenses",
      ],
      nominalVsRealNote: "Outputs nominal liquid cash delta and real inflation-adjusted difference.",
    },
    educationalGuide: {
      whatItCalculates: "Required capital, runway, break-even month, and how assumed business cash compares to staying employed.",
      whenToUse: "Before resigning from a job to bootstrap or launch a new business.",
      keyTradeoffs: [
        "Short-term cash safety and predictable paychecks versus long-term business ownership and upside.",
      ],
      faqs: [
        { q: "Why aren't business equity valuations included?", a: "Early-stage business equity is illiquid and speculative; tracking liquid cash prevents overstating short-term safety." },
      ],
    },
    calculate: calculateBusinessVsEmployed,
  },
  {
    id: "product-pricing-simulator",
    slug: "product-pricing-simulator",
    category: "business",
    title: "Product Pricing Simulator",
    shortTitle: "Product Pricing",
    tagline: "Break down manufacturing, packaging, shipping, fees, taxes, markup, and target-margin prices.",
    description:
      "Calculate total cost per unit, gross profit, contribution margin, markup %, break-even sales quantity, suggested target-margin prices, and elasticity-adjusted operating profit.",
    featured: true,
    popular: false,
    defaultHorizon: 12,
    supportedHorizons: [3, 6, 12, 24],
    inputs: [
      { key: "currentUnitPrice", label: "Current Selling Price", type: "currency", unit: "{currency}", min: 1, max: 10000000, step: 50, defaultValue: 1500, required: true, group: "Pricing & Target", tooltip: "Current selling price per unit." },
      { key: "proposedUnitPrice", label: "Proposed Selling Price", type: "currency", unit: "{currency}", min: 1, max: 10000000, step: 50, defaultValue: 1850, required: true, group: "Pricing & Target", tooltip: "New test selling price to evaluate." },
      { key: "desiredProfitMarginPct", label: "Desired Net Profit Margin", type: "percentage", unit: "%", min: 5, max: 80, step: 1, defaultValue: 30, required: true, group: "Pricing & Target", tooltip: "Target net profit margin % used to solve a suggested selling price." },
      { key: "manufacturingCost", label: "Manufacturing / Purchase Cost", type: "currency", unit: "{currency}", min: 0, max: 10000000, step: 25, defaultValue: 320, required: true, group: "Unit Cost Breakdown", tooltip: "Wholesale or manufacturing COGS per unit." },
      { key: "packagingCost", label: "Packaging Cost / Unit", type: "currency", unit: "{currency}", min: 0, max: 1000000, step: 10, defaultValue: 40, required: true, group: "Unit Cost Breakdown", tooltip: "Box, label, and protective packaging cost per order." },
      { key: "shippingCost", label: "Shipping & Fulfillment / Unit", type: "currency", unit: "{currency}", min: 0, max: 1000000, step: 10, defaultValue: 90, required: true, group: "Unit Cost Breakdown", tooltip: "Average delivery/fulfillment cost per unit." },
      { key: "platformFeePct", label: "Platform / Payment Gateway Fee", type: "percentage", unit: "%", min: 0, max: 40, step: 0.5, defaultValue: 5, required: true, group: "Unit Cost Breakdown", tooltip: "Marketplace commission + card/UPI gateway fee (% of selling price)." },
      { key: "marketingCostPerSale", label: "Marketing Cost / Sale (CAC)", type: "currency", unit: "{currency}", min: 0, max: 10000000, step: 25, defaultValue: 150, required: true, group: "Unit Cost Breakdown", tooltip: "Average ad/marketing spend required to win one unit sale." },
      { key: "taxPct", label: "Indirect Tax / GST Allocation", type: "percentage", unit: "%", min: 0, max: 35, step: 0.5, defaultValue: 12, required: true, group: "Unit Cost Breakdown", tooltip: "Effective tax share absorbed per unit price." },
      { key: "baselineMonthlyUnits", label: "Current Monthly Units Sold", type: "number", unit: "units", min: 1, max: 10000000, step: 10, defaultValue: 250, required: true, group: "Volume & Fixed Overhead", tooltip: "Current monthly unit sales volume." },
      { key: "priceElasticity", label: "Price Elasticity of Demand", type: "number", unit: "coeff", min: -5, max: 0, step: 0.1, defaultValue: -0.8, required: true, group: "Volume & Fixed Overhead", tooltip: "-0.8 means a 10% price hike reduces unit demand by 8%." },
      { key: "monthlyFixedCosts", label: "Monthly Fixed Overhead", type: "currency", unit: "{currency}/mo", min: 0, max: 50000000, step: 5000, defaultValue: 100000, required: true, group: "Volume & Fixed Overhead", tooltip: "Fixed salaries, rent, and platform overhead independent of volume." },
      { key: "monthlyChurnOrDropPct", label: "Monthly Demand Decay / Churn", type: "percentage", unit: "%/mo", min: 0, max: 30, step: 0.5, defaultValue: 2, required: true, group: "Volume & Fixed Overhead", tooltip: "Monthly demand attrition rate applied across the horizon." },
    ],
    presets: {
      conservative: {
        label: "Conservative",
        description: "Highly price-sensitive buyers (elasticity -1.6) & higher marketing CAC.",
        overrides: { priceElasticity: -1.6, proposedUnitPrice: 1750, marketingCostPerSale: 220 },
      },
      moderate: {
        label: "Moderate",
        description: "Moderately inelastic demand (-0.8) with balanced unit costs.",
        overrides: { priceElasticity: -0.8, proposedUnitPrice: 1850, marketingCostPerSale: 150 },
      },
      optimistic: {
        label: "Optimistic",
        description: "Strong pricing power (elasticity -0.4) at premium price.",
        overrides: { priceElasticity: -0.4, proposedUnitPrice: 2050, marketingCostPerSale: 120 },
      },
    },
    assumptions: [
      { title: "Linear Price Elasticity", detail: "Modeled demand changes proportionally as (1 + Elasticity × %PriceChange), floored at 5% of baseline volume." },
    ],
    excludedCosts: [
      "Return/RTO reverse logistics and damaged-in-transit write-offs",
    ],
    riskFactors: [
      { title: "Elasticity Uncertainty", description: "True customer price sensitivity is rarely linear across large price jumps; validate with A/B cohorts.", severity: "high" },
    ],
    limitations: [
      "Models single-SKU pricing without tiered bundling.",
    ],
    methodology: {
      summary: "Sums manufacturing, packaging, shipping, platform fees, tax, and marketing per sale to calculate unit cost, margin %, markup %, suggested target-margin prices, and operating profit.",
      formulaNotes: [
        "Total Unit Cost = Mfg + Packaging + Shipping + Marketing + Price × (Fee% + Tax%)",
        "Target Price = (Mfg + Pkg + Ship + Mktg) / (1 - Fee% - Tax% - TargetMargin%)",
      ],
      nominalVsRealNote: "Operating profit and unit margins are expressed in nominal currency.",
    },
    educationalGuide: {
      whatItCalculates: "Total cost per unit, gross profit, profit margin %, markup %, break-even quantity, and suggested target-margin prices.",
      whenToUse: "Before launching a product SKU, repricing a catalog, or absorbing higher shipping/platform fees.",
      keyTradeoffs: [
        "Higher margin per sale with fewer units versus higher market share at thinner unit economics.",
      ],
      faqs: [
        { q: "What is the difference between Margin % and Markup %?", a: "Margin is profit divided by selling price; markup is profit divided by total unit cost." },
      ],
    },
    calculate: calculateProductPricing,
  },
  {
    id: "business-break-even-simulator",
    slug: "business-break-even-simulator",
    category: "business",
    title: "Business Break-even Simulator",
    shortTitle: "Business Break-even",
    tagline: "Find break-even units, break-even revenue, capex payback, and profit across sales volumes.",
    description:
      "Understand how fixed overhead, variable cost per unit, selling price, optional secondary revenue streams, and monthly sales growth govern profitability. Explicitly handles zero or negative margins.",
    featured: false,
    popular: true,
    defaultHorizon: 24,
    supportedHorizons: [3, 6, 12, 24],
    inputs: [
      { key: "upfrontSetupCost", label: "Upfront Setup / Capex Cost", type: "currency", unit: "{currency}", min: 0, max: 100000000, step: 10000, defaultValue: 250000, required: true, group: "Cost Structure", tooltip: "Initial store buildout, equipment, or product launch investment." },
      { key: "monthlyFixedCosts", label: "Fixed Monthly Costs", type: "currency", unit: "{currency}/mo", min: 0, max: 50000000, step: 2000, defaultValue: 75000, required: true, group: "Cost Structure", tooltip: "Rent, base salaries, software, and utilities paid regardless of sales." },
      { key: "monthlySecondaryRevenue", label: "Optional Secondary Revenue / Mo", type: "currency", unit: "{currency}/mo", min: 0, max: 50000000, step: 1000, defaultValue: 0, required: true, group: "Cost Structure", tooltip: "Optional recurring retainers, subscriptions, or ancillary revenue offsetting fixed costs." },
      { key: "sellingPricePerUnit", label: "Selling Price / Unit", type: "currency", unit: "{currency}", min: 1, max: 10000000, step: 50, defaultValue: 1200, required: true, group: "Unit Economics", tooltip: "Average net revenue collected per unit or order." },
      { key: "variableCostPerUnit", label: "Variable Cost / Unit", type: "currency", unit: "{currency}", min: 0, max: 10000000, step: 50, defaultValue: 450, required: true, group: "Unit Economics", tooltip: "Materials, packaging, shipping, and transaction fees per unit." },
      { key: "initialMonthlyUnits", label: "Expected Monthly Sales (Units)", type: "number", unit: "units", min: 0, max: 1000000, step: 5, defaultValue: 65, required: true, group: "Sales Volume", tooltip: "Expected units sold in Month 1." },
      { key: "monthlyUnitGrowthPct", label: "Monthly Sales Volume Growth", type: "percentage", unit: "%/mo", min: -20, max: 50, step: 1, defaultValue: 8, required: true, group: "Sales Volume", tooltip: "Monthly compounding rate of unit sales growth." },
    ],
    presets: {
      conservative: {
        label: "Conservative",
        description: "Lower initial volume (50 units) and 4% monthly sales growth.",
        overrides: { initialMonthlyUnits: 50, monthlyUnitGrowthPct: 4, monthlySecondaryRevenue: 0 },
      },
      moderate: {
        label: "Moderate",
        description: "65 starting units growing 8% per month.",
        overrides: { initialMonthlyUnits: 65, monthlyUnitGrowthPct: 8, monthlySecondaryRevenue: 0 },
      },
      optimistic: {
        label: "Optimistic",
        description: "90 starting units, 14% growth, and ₹15k/mo secondary revenue.",
        overrides: { initialMonthlyUnits: 90, monthlyUnitGrowthPct: 14, monthlySecondaryRevenue: 15000 },
      },
    },
    assumptions: [
      { title: "Constant Unit Costs", detail: "Variable cost per unit stays constant across volume tiers unless adjusted manually." },
    ],
    excludedCosts: [
      "Income taxes on profits once cumulative profit turns positive",
      "Working capital tied up in advance inventory purchases",
    ],
    riskFactors: [
      { title: "Zero or Negative Unit Margin", description: "If variable cost equals or exceeds selling price, scaling volume accelerates losses.", severity: "high" },
    ],
    limitations: [
      "Step-function fixed costs (e.g. hiring a second shift at 500 units) are not triggered automatically.",
    ],
    methodology: {
      summary: "Computes unit contribution margin, solves monthly break-even units against net fixed costs, evaluates profit across 0.5x–2.0x sales volumes, and tracks capex payback.",
      formulaNotes: [
        "Break-Even Units = max(0, FixedCosts - SecondaryRev) / (Selling Price - Variable Cost)",
      ],
      nominalVsRealNote: "Outputs nominal unit thresholds, revenue, and cumulative operating profit.",
    },
    educationalGuide: {
      whatItCalculates: "Contribution margin, break-even units & revenue, expected monthly profit/loss, and profit across multiple sales volumes.",
      whenToUse: "Before signing a lease, launching a physical/digital product, or committing fixed monthly overhead.",
      keyTradeoffs: [
        "Higher upfront automation/capex to lower variable cost versus keeping fixed costs minimal.",
      ],
      faqs: [
        { q: "What happens if variable cost exceeds selling price?", a: "The simulator flags a negative contribution margin alert because every extra unit sold increases losses." },
      ],
    },
    calculate: calculateBusinessBreakEven,
  },
  {
    id: "hiring-vs-outsourcing",
    slug: "hiring-vs-outsourcing",
    category: "business",
    title: "Hiring vs Outsourcing Simulator",
    shortTitle: "Hiring vs Outsourcing",
    tagline: "Compare loaded salary, recruiting, equipment, training, and ramp-up against contractor spend.",
    description:
      "Model employee salary, benefits, recruiting, equipment, training, ramp-up productivity, weekly workload hours, and management overhead to find the break-even workload threshold.",
    featured: false,
    popular: false,
    defaultHorizon: 12,
    supportedHorizons: [3, 6, 12, 24],
    inputs: [
      { key: "employeeMonthlySalary", label: "Employee Gross Monthly Salary", type: "currency", unit: "{currency}/mo", min: 5000, max: 5000000, step: 2500, defaultValue: 65000, required: true, group: "In-House Hire", tooltip: "Base monthly gross salary for a full-time hire." },
      { key: "employerOverheadPct", label: "Benefits, Insurance & Overhead", type: "percentage", unit: "%", min: 0, max: 60, step: 1, defaultValue: 20, required: true, group: "In-House Hire", tooltip: "Payroll taxes, health insurance, statutory benefits, and workspace overhead (% of salary)." },
      { key: "recruitingAndEquipmentCost", label: "Recruiting & Equipment Costs", type: "currency", unit: "{currency}", min: 0, max: 5000000, step: 5000, defaultValue: 45000, required: true, group: "In-House Hire", tooltip: "One-time hiring fees, job board spend, laptop, and workstation setup." },
      { key: "trainingCost", label: "Onboarding & Training Costs", type: "currency", unit: "{currency}", min: 0, max: 5000000, step: 2500, defaultValue: 15000, required: true, group: "In-House Hire", tooltip: "Upfront training programs, certifications, and manager onboarding investment." },
      { key: "rampUpMonths", label: "Onboarding Ramp-Up Period", type: "integer", unit: "mos", min: 0, max: 6, step: 1, defaultValue: 2, required: true, group: "In-House Hire", tooltip: "Months until new hire reaches full productivity." },
      { key: "rampUpProductivityPct", label: "Ramp-Up Productivity", type: "percentage", unit: "%", min: 10, max: 100, step: 5, defaultValue: 55, required: true, group: "In-House Hire", tooltip: "Average output % during the onboarding months." },
      { key: "weeklyWorkloadHours", label: "Expected Weekly Workload", type: "number", unit: "hrs/wk", min: 2, max: 60, step: 1, defaultValue: 25, required: true, group: "Outsourcing & Load", tooltip: "Actual weekly hours of work required (contractors bill only for these hours)." },
      { key: "contractorHourlyRate", label: "Outsourcing Hourly Rate", type: "currency", unit: "{currency}/hr", min: 50, max: 100000, step: 50, defaultValue: 950, required: true, group: "Outsourcing & Load", tooltip: "All-in hourly rate charged by external freelancer or agency." },
      { key: "monthlyManagementHoursDiff", label: "Extra Admin / Mgmt Hours Diff / Mo", type: "number", unit: "hrs/mo", min: 0, max: 80, step: 1, defaultValue: 4, required: true, group: "Outsourcing & Load", tooltip: "Extra monthly coordination hours required to brief and review external contractors." },
      { key: "managementHourlyValue", label: "Management Hour Value", type: "currency", unit: "{currency}/hr", min: 0, max: 50000, step: 100, defaultValue: 1200, required: true, group: "Outsourcing & Load", tooltip: "Internal opportunity cost per hour of founder/manager coordination." },
    ],
    presets: {
      conservative: {
        label: "Conservative",
        description: "Higher contractor rate, ₹25k training, and 3-month employee ramp-up.",
        overrides: { contractorHourlyRate: 1200, trainingCost: 25000, rampUpMonths: 3, weeklyWorkloadHours: 30 },
      },
      moderate: {
        label: "Moderate",
        description: "25 hrs/week workload at balanced loaded salary vs contractor rate.",
        overrides: { contractorHourlyRate: 950, trainingCost: 15000, rampUpMonths: 2, weeklyWorkloadHours: 25 },
      },
      optimistic: {
        label: "Optimistic",
        description: "Full 38 hrs/week steady workload favoring an in-house hire.",
        overrides: { weeklyWorkloadHours: 38, contractorHourlyRate: 1100, trainingCost: 10000, rampUpMonths: 1 },
      },
    },
    assumptions: [
      { title: "Ramp-Up Backfill", detail: "When an employee is ramping up below needed weekly hours, uncovered hours are valued at contractor backfill rate." },
    ],
    excludedCosts: [
      "Severance or termination notice cost if workload drops",
      "Strategic value of proprietary IP staying strictly internal",
    ],
    riskFactors: [
      { title: "Overestimating Utilization", description: "Hiring full-time for 20 hours/week of real work creates permanent idle payroll cost.", severity: "medium" },
    ],
    limitations: [
      "Non-financial trade-offs (team culture, availability, and institutional control) must be weighed alongside direct cost.",
    ],
    methodology: {
      summary: "Accumulates loaded employee salary, recruiting, equipment, training, and ramp-up backfill against variable contractor hours + management overhead, solving the crossover weekly workload threshold.",
      formulaNotes: [
        "Loaded Monthly Hire Cost = Salary × (1 + Overhead%)",
        "Break-Even Weekly Hours = (Loaded Hire Cost - Mgmt Cost) / (Contractor Rate × 4.33)",
      ],
      nominalVsRealNote: "All talent costs are reported in nominal currency.",
    },
    educationalGuide: {
      whatItCalculates: "Total in-house employment cost, outsourcing cost, cost difference, break-even workload, and non-financial trade-offs.",
      whenToUse: "When scaling operations, engineering, design, or marketing support for the first time.",
      keyTradeoffs: [
        "Elastic variable cost and specialized speed (outsourcing) versus lower hourly cost at high utilization and deeper team control (hiring).",
      ],
      faqs: [
        { q: "What goes into Benefits & Overhead %?", a: "Include employer statutory contributions, health insurance, paid leave buffer, software licenses, and workspace overhead (commonly 15%–25%)." },
      ],
    },
    calculate: calculateHiringVsOutsourcing,
  },
  {
    id: "marketing-budget-simulator",
    slug: "marketing-budget-simulator",
    category: "business",
    title: "Marketing Budget Simulator",
    shortTitle: "Marketing Budget",
    tagline: "Model ad spend, CPC, conversion assumptions, estimated revenue, CAC, and ROAS across channels.",
    description:
      "Simulate estimated clicks, conversions, revenue, blended CAC, contribution after spend, illustrative ROAS, and conversion sensitivity. All traffic and conversion numbers are strictly user assumptions.",
    featured: false,
    popular: false,
    defaultHorizon: 12,
    supportedHorizons: [3, 6, 12, 24],
    inputs: [
      {
        key: "marketingChannel",
        label: "Marketing Channel Label",
        type: "select",
        unit: "",
        defaultValue: "search",
        required: true,
        group: "Channel & Budget",
        tooltip: "Channel label for your scenario assumptions (does not fabricate channel benchmarks).",
        options: [
          { value: "search", label: "Search / Paid Intent Ads" },
          { value: "social", label: "Paid Social Media" },
          { value: "content", label: "Content / SEO Distribution" },
          { value: "partnerships", label: "Email / Partnerships" },
        ],
      },
      { key: "monthlyAdSpend", label: "Monthly Marketing Spend", type: "currency", unit: "{currency}/mo", min: 1000, max: 50000000, step: 5000, defaultValue: 50000, required: true, group: "Channel & Budget", tooltip: "Direct monthly budget spent on paid clicks or campaign distribution." },
      { key: "agencyOrToolFee", label: "Creative, Agency & Tool Fees", type: "currency", unit: "{currency}/mo", min: 0, max: 10000000, step: 1000, defaultValue: 10000, required: true, group: "Channel & Budget", tooltip: "Fixed monthly marketing management, creative, and analytics costs." },
      { key: "avgCostPerClick", label: "Assumed Average CPC", type: "currency", unit: "{currency}/click", min: 1, max: 50000, step: 5, defaultValue: 25, required: true, group: "Traffic Assumptions", tooltip: "Your assumed average cost per click (never a guaranteed benchmark)." },
      { key: "conversionRatePct", label: "Assumed Click Conversion Rate", type: "percentage", unit: "%", min: 0.1, max: 50, step: 0.2, defaultValue: 2.0, required: true, group: "Traffic Assumptions", tooltip: "Your assumed % of clicks that convert into paying customers." },
      { key: "averageOrderValue", label: "Average Order Value (AOV)", type: "currency", unit: "{currency}", min: 50, max: 10000000, step: 100, defaultValue: 4500, required: true, group: "Unit Economics", tooltip: "Average revenue per purchase." },
      { key: "repeatPurchasesPerCustomer", label: "Assumed Repeat Purchases", type: "number", unit: "orders", min: 1, max: 36, step: 0.2, defaultValue: 2.0, required: true, group: "Unit Economics", tooltip: "Assumed total orders per acquired customer over their active lifetime." },
      { key: "grossMarginPct", label: "Gross Margin %", type: "percentage", unit: "%", min: 5, max: 100, step: 1, defaultValue: 65, required: true, group: "Unit Economics", tooltip: "Gross margin remaining after COGS/delivery to pay for marketing." },
      { key: "adFatigueDecayPct", label: "Monthly Ad Efficiency Decay", type: "percentage", unit: "%/mo", min: 0, max: 15, step: 0.5, defaultValue: 1.5, required: true, group: "Unit Economics", tooltip: "Gradual monthly diminishing returns as core audiences saturate (0% = constant efficiency)." },
    ],
    presets: {
      conservative: {
        label: "Conservative",
        description: "Higher ₹35 CPC, lower 1.2% conversion, and 3% monthly fatigue.",
        overrides: { avgCostPerClick: 35, conversionRatePct: 1.2, adFatigueDecayPct: 3, repeatPurchasesPerCustomer: 1.5 },
      },
      moderate: {
        label: "Moderate",
        description: "Assumed ₹25 CPC, 2.0% conversion rate, and 2.0x repeat orders.",
        overrides: { avgCostPerClick: 25, conversionRatePct: 2.0, adFatigueDecayPct: 1.5, repeatPurchasesPerCustomer: 2.0 },
      },
      optimistic: {
        label: "Optimistic",
        description: "Lower ₹18 CPC, 3.0% conversion, and 2.8x customer repeat rate.",
        overrides: { avgCostPerClick: 18, conversionRatePct: 3.0, adFatigueDecayPct: 0.5, repeatPurchasesPerCustomer: 2.8 },
      },
    },
    assumptions: [
      { title: "User-Defined Traffic Inputs", detail: "Estimated clicks, conversions, and ROAS depend strictly on your entered CPC and conversion assumptions." },
      { title: "Cohort LTV Attribution", detail: "Expected repeat-purchase gross profit is attributed to the acquisition month cohort." },
    ],
    excludedCosts: [
      "Sales team commissions and fixed corporate overhead outside marketing",
    ],
    riskFactors: [
      { title: "Conversion Drop Sensitivity", description: "A 25% drop in conversion rate increases CAC by 33% and can turn contribution negative.", severity: "high" },
    ],
    limitations: [
      "Does not fabricate channel benchmarks or guarantee ad platform performance.",
    ],
    methodology: {
      summary: "Computes clicks = AdSpend / CPC, conversions = Clicks × Conversion%, revenue, blended CAC, contribution after spend, illustrative ROAS, and -25%/+25% conversion sensitivity.",
      formulaNotes: [
        "Estimated Clicks = Ad Spend / Assumed CPC",
        "Blended CAC = Total Spend / (Clicks × Conversion%)",
      ],
      nominalVsRealNote: "All revenue, CAC, and contribution outputs are in nominal currency.",
    },
    educationalGuide: {
      whatItCalculates: "Estimated clicks, conversions, revenue, acquisition cost, contribution after spend, illustrative ROAS, and sensitivity range.",
      whenToUse: "Before committing monthly ad spend or hiring a performance marketing agency.",
      keyTradeoffs: [
        "Faster top-line growth versus protecting unit payback margins as ad channels saturate.",
      ],
      faqs: [
        { q: "Does the channel dropdown pull external benchmarks?", a: "No. It labels your scenario cleanly; all CPC and conversion figures come solely from your own inputs." },
      ],
    },
    calculate: calculateMarketingBudget,
  },
  {
    id: "side-hustle-growth-simulator",
    slug: "side-hustle-growth-simulator",
    category: "business",
    title: "Side Hustle Growth Simulator",
    shortTitle: "Side Hustle Growth",
    tagline: "Project revenue, operating profit, setup break-even, and time commitment alongside your job.",
    description:
      "Simulate weekly hours, initial setup cost, monthly operating and marketing expenses, average revenue per sale, reinvestment %, and growth assumptions across 3 to 24 months.",
    featured: false,
    popular: true,
    defaultHorizon: 24,
    supportedHorizons: [3, 6, 12, 24],
    inputs: [
      { key: "weeklyHoursInvested", label: "Hours Available / Week", type: "number", unit: "hrs/wk", min: 1, max: 45, step: 1, defaultValue: 12, required: true, group: "Time & Setup", tooltip: "Hours per week available alongside your job or studies." },
      { key: "initialSetupCost", label: "Initial Setup Costs", type: "currency", unit: "{currency}", min: 0, max: 5000000, step: 1000, defaultValue: 20000, required: true, group: "Time & Setup", tooltip: "One-time domain, equipment, or initial inventory spend." },
      { key: "startingMonthlyRevenue", label: "Current Monthly Revenue", type: "currency", unit: "{currency}/mo", min: 0, max: 5000000, step: 1000, defaultValue: 15000, required: true, group: "Revenue & Expenses", tooltip: "Current or Month 1 gross monthly revenue." },
      { key: "avgRevenuePerSale", label: "Average Revenue / Customer", type: "currency", unit: "{currency}", min: 50, max: 1000000, step: 100, defaultValue: 2500, required: true, group: "Revenue & Expenses", tooltip: "Average price per order or client engagement." },
      { key: "monthlyGrowthPct", label: "Assumed Monthly Revenue Growth", type: "percentage", unit: "%/mo", min: -10, max: 40, step: 0.5, defaultValue: 10, required: true, group: "Revenue & Expenses", tooltip: "Assumption-driven compounding monthly revenue growth rate." },
      { key: "monthlyOperatingExpenses", label: "Monthly Operating Expenses", type: "currency", unit: "{currency}/mo", min: 0, max: 5000000, step: 500, defaultValue: 3500, required: true, group: "Revenue & Expenses", tooltip: "Software, hosting, fulfillment, or fixed monthly costs." },
      { key: "monthlyMarketingSpend", label: "Monthly Marketing Expenses", type: "currency", unit: "{currency}/mo", min: 0, max: 5000000, step: 500, defaultValue: 2500, required: true, group: "Revenue & Expenses", tooltip: "Monthly ads, sponsorships, or outreach tools." },
      { key: "taxRatePct", label: "Effective Tax Rate on Profit", type: "percentage", unit: "%", min: 0, max: 50, step: 1, defaultValue: 15, required: true, group: "Reinvestment & Goal", tooltip: "Marginal tax applied to side-hustle profit." },
      { key: "reinvestmentPct", label: "Reinvestment Percentage", type: "percentage", unit: "%", min: 0, max: 100, step: 5, defaultValue: 30, required: true, group: "Reinvestment & Goal", tooltip: "Share of after-tax profit reinvested rather than withdrawn." },
      { key: "targetMonthlyIncome", label: "Target Monthly Profit Goal", type: "currency", unit: "{currency}/mo", min: 1000, max: 10000000, step: 2500, defaultValue: 60000, required: true, group: "Reinvestment & Goal", tooltip: "Monthly after-tax profit milestone." },
    ],
    presets: {
      conservative: {
        label: "Conservative",
        description: "Slower 5% assumed monthly growth and higher marketing spend.",
        overrides: { monthlyGrowthPct: 5, startingMonthlyRevenue: 10000, monthlyMarketingSpend: 3500 },
      },
      moderate: {
        label: "Moderate",
        description: "12 hrs/wk with 10% assumed monthly compounding growth.",
        overrides: { monthlyGrowthPct: 10, startingMonthlyRevenue: 15000, monthlyMarketingSpend: 2500 },
      },
      optimistic: {
        label: "Optimistic",
        description: "Strong 15% assumed monthly growth with lean operating costs.",
        overrides: { monthlyGrowthPct: 15, startingMonthlyRevenue: 20000, monthlyOperatingExpenses: 2500 },
      },
    },
    assumptions: [
      { title: "Assumption-Driven Projection", detail: "Monthly growth and sales volume reflect user assumptions, not guaranteed traction." },
    ],
    excludedCosts: [
      "Day-job promotion slowdown if side hustle consumes peak energy",
    ],
    riskFactors: [
      { title: "Hourly Capacity Ceiling", description: "Service-based side hustles stall once weekly hours are 100% booked unless rates rise or delivery is productized.", severity: "medium" },
    ],
    limitations: [
      "Compounding monthly growth rates should be treated cautiously beyond 12 months.",
    ],
    methodology: {
      summary: "Compounds monthly revenue, subtracts operating and marketing expenses plus taxes, splits after-tax profit into reinvestment vs earnings, and computes setup break-even and total time commitment.",
      formulaNotes: [
        "Operating Profit_m = Revenue_m - OperatingExp - MarketingExp",
        "After-Tax Profit_m = Operating Profit_m - Tax",
      ],
      nominalVsRealNote: "Profit milestones and cumulative earnings are shown in nominal currency.",
    },
    educationalGuide: {
      whatItCalculates: "Monthly revenue trajectory, operating profit, cumulative earnings, total investment, break-even month, and hours committed.",
      whenToUse: "When building a consulting practice, creator business, or micro-SaaS while keeping your day job.",
      keyTradeoffs: [
        "Free evenings/weekends now versus building a second income stream that can eventually replace salary dependence.",
      ],
      faqs: [
        { q: "Why track Reinvestment %?", a: "Reinvesting early profits into tools, ads, or outsourcing lets revenue grow faster than your personal weekly hours." },
      ],
    },
    calculate: calculateSideHustleGrowth,
  },
];
