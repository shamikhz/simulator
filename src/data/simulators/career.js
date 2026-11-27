import { calculateJobVsFreelance } from "@/engines/career/job-vs-freelancing";
import { calculateJobSwitch } from "@/engines/career/job-switch-comparison";
import { calculateCareerBreak } from "@/engines/career/career-break-simulator";
import { calculateSkillInvestment } from "@/engines/career/skill-learning-investment";
import { calculateSalaryGrowth } from "@/engines/career/salary-growth-scenario";
import { calculateFullTimeVsPartTime } from "@/engines/career/full-time-vs-part-time";

export const CAREER_SIMULATORS = [
  {
    id: "job-vs-freelancing",
    slug: "job-vs-freelancing",
    category: "career",
    title: "Job vs Freelancing Simulator",
    shortTitle: "Job vs Freelancing",
    tagline: "Compare salaried total compensation against independent freelancing after taxes, insurance, and bench time.",
    description:
      "Simulate 3 to 24 months of salaried employment versus freelancing, factoring in billable utilization, ramp-up months, business expenses, self-paid benefits, and break-even hourly rates.",
    featured: true,
    popular: true,
    defaultHorizon: 12,
    supportedHorizons: [3, 6, 12, 24],
    inputs: [
      { key: "monthlyGrossSalary", label: "Monthly Gross Salary", type: "currency", unit: "{currency}/mo", min: 0, max: 5000000, step: 5000, defaultValue: 90000, required: true, group: "Salaried Role", tooltip: "Gross monthly base pay before income tax." },
      { key: "employerBenefitsValue", label: "Employer Benefits Value", type: "currency", unit: "{currency}/mo", min: 0, max: 500000, step: 1000, defaultValue: 12000, required: true, group: "Salaried Role", tooltip: "Monthly value of employer PF/pension match, health insurance, and perks." },
      { key: "annualRaisePct", label: "Expected Annual Raise", type: "percentage", unit: "%/yr", min: 0, max: 50, step: 0.5, defaultValue: 8, required: true, group: "Salaried Role", tooltip: "Annual salary increment applied every 12 months." },
      { key: "salariedTaxPct", label: "Effective Salaried Tax Rate", type: "percentage", unit: "%", min: 0, max: 60, step: 0.5, defaultValue: 15, required: true, group: "Salaried Role", tooltip: "Average effective income tax deducted from gross salary." },
      { key: "hourlyRate", label: "Freelance Billable Rate", type: "currency", unit: "{currency}/hr", min: 0, max: 100000, step: 100, defaultValue: 1600, required: true, group: "Freelance Practice", tooltip: "Gross hourly rate billed to clients." },
      { key: "billableHoursPerWeek", label: "Target Working Hours / Week", type: "number", unit: "hrs/wk", min: 1, max: 80, step: 1, defaultValue: 35, required: true, group: "Freelance Practice", tooltip: "Total weekly capacity allocated to client work and prospecting." },
      { key: "utilizationPct", label: "Billable Utilization", type: "percentage", unit: "%", min: 0, max: 100, step: 1, defaultValue: 65, required: true, group: "Freelance Practice", tooltip: "Share of working hours actually billed to paying clients (rest is admin, pitching, and bench time)." },
      { key: "rampUpMonths", label: "Client Ramp-Up Period", type: "integer", unit: "mos", min: 0, max: 12, step: 1, defaultValue: 2, required: true, group: "Freelance Practice", tooltip: "Initial months with reduced billing while building client pipeline." },
      { key: "monthlyBusinessExpenses", label: "Business & Software Costs", type: "currency", unit: "{currency}/mo", min: 0, max: 500000, step: 500, defaultValue: 6000, required: true, group: "Costs & Macro", tooltip: "Tools, coworking, accounting, and marketing spend." },
      { key: "selfPaidBenefitsCost", label: "Self-Paid Insurance & Retirement", type: "currency", unit: "{currency}/mo", min: 0, max: 500000, step: 500, defaultValue: 8000, required: true, group: "Costs & Macro", tooltip: "Personal health cover and retirement contributions previously subsidized by an employer." },
      { key: "freelanceTaxPct", label: "Effective Freelance Tax Rate", type: "percentage", unit: "%", min: 0, max: 60, step: 0.5, defaultValue: 15, required: true, group: "Costs & Macro", tooltip: "Effective tax rate on net taxable freelance profit (after business expenses)." },
      { key: "inflationPct", label: "Annual Inflation", type: "percentage", unit: "%/yr", min: 0, max: 25, step: 0.5, defaultValue: 6, required: true, group: "Costs & Macro", tooltip: "Used to express cumulative advantage in today's purchasing power." },
    ],
    presets: {
      conservative: {
        label: "Conservative",
        description: "Slower 4-month client ramp-up and 50% billable utilization.",
        overrides: { utilizationPct: 50, rampUpMonths: 4, hourlyRate: 1400, monthlyBusinessExpenses: 8000 },
      },
      moderate: {
        label: "Moderate",
        description: "Balanced 65% utilization with a 2-month ramp-up period.",
        overrides: { utilizationPct: 65, rampUpMonths: 2, hourlyRate: 1600, monthlyBusinessExpenses: 6000 },
      },
      optimistic: {
        label: "Optimistic",
        description: "Strong 80% utilization, minimal ramp-up, and premium rate.",
        overrides: { utilizationPct: 80, rampUpMonths: 1, hourlyRate: 2100, monthlyBusinessExpenses: 6000 },
      },
    },
    assumptions: [
      { title: "Linear Ramp-Up", detail: "During ramp-up month m, billable volume scales as m / (rampUpMonths + 1) before reaching steady utilization." },
      { title: "Benefits Parity", detail: "Employer benefits are added to salaried cash; freelancers pay their own insurance and retirement out of pocket." },
      { title: "4.33 Weeks / Month", detail: "Monthly freelance hours equal weekly target hours × 4.33 × utilization%." },
    ],
    excludedCosts: [
      "Unpaid sick days or multi-week vacations beyond what your utilization percentage already captures",
      "Late client invoice collections or bad-debt write-offs",
      "GST/VAT pass-through compliance fees if applicable",
    ],
    riskFactors: [
      { title: "Pipeline Dry Spells", description: "Client churn can drop utilization suddenly while insurance and software expenses continue.", severity: "high" },
      { title: "Underpricing Overhead", description: "Comparing gross freelance rate directly to salaried pay ignores unpaid admin and self-paid benefits.", severity: "medium" },
    ],
    limitations: [
      "Does not model variable quarterly advance-tax penalties or progressive slab jumps mid-year.",
      "Assumes steady hourly billing rather than lumpy milestone retainers.",
    ],
    methodology: {
      summary: "Calculates month-by-month after-tax cashflow for both paths, compares cumulative net wealth, and solves the break-even hourly rate required to match steady-state salaried total value.",
      formulaNotes: [
        "Salaried Monthly Value = Gross × (1 - Tax%) + Employer Benefits",
        "Freelance Monthly Net = (Hours × 4.33 × Util% × Ramp × Rate) - BizExp - SelfBenefits - Tax%",
      ],
      nominalVsRealNote: "Primary output shows nominal currency difference alongside inflation-adjusted real purchasing power.",
    },
    educationalGuide: {
      whatItCalculates: "Whether independent freelancing beats your salaried package once unbilled time, overhead, and self-funded benefits are accounted for.",
      whenToUse: "Before resigning from a full-time role to consult, or when setting a minimum hourly/retainer rate for new freelance clients.",
      keyTradeoffs: [
        "Higher ceiling and schedule autonomy versus guaranteed monthly salary deposits.",
        "Tax deductibility of business expenses versus administrative overhead of invoicing and compliance.",
      ],
      faqs: [
        { q: "Why is utilization set to 65% by default?", a: "Independent professionals typically spend 25–35% of work hours on sales, proposals, invoicing, and upskilling rather than billable delivery." },
        { q: "How is the break-even hourly rate computed?", a: "It solves for the hourly rate needed at your steady utilization to match your salaried take-home pay plus employer benefits after freelance expenses and tax." },
      ],
    },
    calculate: calculateJobVsFreelance,
  },
  {
    id: "job-switch-comparison",
    slug: "job-switch-comparison",
    category: "career",
    title: "Job Switch Comparison Simulator",
    shortTitle: "Job Switch Comparison",
    tagline: "Weigh a new job offer against staying put, including benefits, monthly expenses, bonuses, and switching costs.",
    description:
      "Evaluate whether switching jobs improves projected income and net savings over 3 to 60 months after accounting for relocation/buyout expenses, commute changes, benefits, bonuses, and annual raises.",
    featured: true,
    popular: true,
    defaultHorizon: 12,
    supportedHorizons: [3, 6, 12, 24, 36],
    inputs: [
      { key: "currentMonthlyNet", label: "Current Monthly Take-Home", type: "currency", unit: "{currency}/mo", min: 0, max: 5000000, step: 2000, defaultValue: 75000, required: true, group: "Current Role", tooltip: "Monthly net salary received in your current job." },
      { key: "currentBenefitsMonthly", label: "Current Monthly Benefits", type: "currency", unit: "{currency}/mo", min: 0, max: 500000, step: 1000, defaultValue: 8000, required: true, group: "Current Role", tooltip: "Employer PF/pension match, health insurance, and meal/wellness perks." },
      { key: "currentAnnualBonus", label: "Current Annual Bonus (Net)", type: "currency", unit: "{currency}/yr", min: 0, max: 10000000, step: 5000, defaultValue: 60000, required: true, group: "Current Role", tooltip: "Expected after-tax annual performance bonus paid at year end." },
      { key: "currentRaisePct", label: "Current Annual Raise", type: "percentage", unit: "%/yr", min: 0, max: 50, step: 0.5, defaultValue: 7, required: true, group: "Current Role", tooltip: "Expected yearly increment if you stay." },
      { key: "currentMonthlyExpenses", label: "Current Monthly Living Expenses", type: "currency", unit: "{currency}/mo", min: 0, max: 5000000, step: 1000, defaultValue: 40000, required: true, group: "Current Role", tooltip: "Monthly rent, food, bills, and base commute in your current role." },
      { key: "newMonthlyNet", label: "New Offer Monthly Take-Home", type: "currency", unit: "{currency}/mo", min: 0, max: 5000000, step: 2000, defaultValue: 95000, required: true, group: "New Offer", tooltip: "Monthly net salary in the new offer." },
      { key: "newBenefitsMonthly", label: "New Offer Monthly Benefits", type: "currency", unit: "{currency}/mo", min: 0, max: 500000, step: 1000, defaultValue: 10000, required: true, group: "New Offer", tooltip: "Monthly employer benefits value at the new company." },
      { key: "newAnnualBonus", label: "New Offer Annual Bonus (Net)", type: "currency", unit: "{currency}/yr", min: 0, max: 10000000, step: 5000, defaultValue: 80000, required: true, group: "New Offer", tooltip: "Projected net annual variable bonus at the new company." },
      { key: "newRaisePct", label: "New Role Annual Raise", type: "percentage", unit: "%/yr", min: 0, max: 50, step: 0.5, defaultValue: 10, required: true, group: "New Offer", tooltip: "Expected yearly increment at the new company." },
      { key: "newMonthlyExpenses", label: "New Role Monthly Living Expenses", type: "currency", unit: "{currency}/mo", min: 0, max: 5000000, step: 1000, defaultValue: 42000, required: true, group: "New Offer", tooltip: "Expected rent and living expenses in the new job's city/setup." },
      { key: "joiningBonus", label: "Joining Bonus (Net)", type: "currency", unit: "{currency}", min: 0, max: 5000000, step: 5000, defaultValue: 50000, required: true, group: "Transition & Extras", tooltip: "One-time after-tax sign-on bonus received upon joining." },
      { key: "annualEquityValue", label: "Annual Vested Equity Value", type: "currency", unit: "{currency}/yr", min: 0, max: 10000000, step: 5000, defaultValue: 60000, required: true, group: "Transition & Extras", tooltip: "Estimated annual net value of liquid RSUs or vested stock." },
      { key: "switchingCostOrGap", label: "Joining / Relocation / Notice Cost", type: "currency", unit: "{currency}", min: 0, max: 5000000, step: 2000, defaultValue: 40000, required: true, group: "Transition & Extras", tooltip: "Relocation expenses, notice-period buyout, or unpaid days between jobs." },
      { key: "monthlyExtraCommuteCost", label: "Extra Monthly Commute Cost", type: "currency", unit: "{currency}/mo", min: 0, max: 500000, step: 500, defaultValue: 3000, required: true, group: "Transition & Extras", tooltip: "Additional monthly transport/parking cost compared to current role." },
      { key: "inflationPct", label: "Annual Inflation", type: "percentage", unit: "%/yr", min: 0, max: 25, step: 0.5, defaultValue: 6, required: true, group: "Transition & Extras", tooltip: "Used to compute inflation-adjusted real savings advantage." },
    ],
    presets: {
      conservative: {
        label: "Conservative",
        description: "0 equity realization, higher switching cost, and modest bonus.",
        overrides: { annualEquityValue: 0, newAnnualBonus: 40000, switchingCostOrGap: 75000, monthlyExtraCommuteCost: 6000 },
      },
      moderate: {
        label: "Moderate",
        description: "Balanced offer assumptions with standard commute and joining bonus.",
        overrides: { annualEquityValue: 60000, newAnnualBonus: 80000, switchingCostOrGap: 40000, monthlyExtraCommuteCost: 3000 },
      },
      optimistic: {
        label: "Optimistic",
        description: "Full equity vesting, low transition friction, and strong annual raise.",
        overrides: { annualEquityValue: 120000, newRaisePct: 14, switchingCostOrGap: 15000, monthlyExtraCommuteCost: 1000 },
      },
    },
    assumptions: [
      { title: "Annual Bonus Timing", detail: "Annual bonuses are credited every 12th month." },
      { title: "Equity Accrual", detail: "Vested annual equity is spread evenly across 12 months for timeline comparability." },
    ],
    excludedCosts: [
      "Unvested equity or bonus forfeited at your current employer if not entered in Switching Cost",
      "Clawback liability if you leave before a joining-bonus retention period",
    ],
    riskFactors: [
      { title: "Illiquid Paper Equity", description: "Private startup options may have zero short-term cash value despite high paper valuations.", severity: "high" },
      { title: "Probation & Culture Risk", description: "Role mismatch in the first 6 months carries switching costs without guaranteed bonus payout.", severity: "medium" },
    ],
    limitations: [
      "Does not score non-monetary factors such as manager quality, learning velocity, or work-life balance.",
    ],
    methodology: {
      summary: "Accumulates monthly net pay, benefits, raises, bonuses, and prorated equity minus living expenses, commute, and transition costs to compute net savings advantage and break-even month.",
      formulaNotes: [
        "Net Savings_m = (Base × Raise + Benefits + Equity/12 + Bonus) - (LivingExp + ExtraCommute)",
      ],
      nominalVsRealNote: "End-of-horizon net savings advantage is shown in both nominal and inflation-adjusted real currency.",
    },
    educationalGuide: {
      whatItCalculates: "True cumulative income and net savings difference of switching jobs after living cost, commute, and transition drains.",
      whenToUse: "When comparing a competing offer letter against staying for your next appraisal cycle.",
      keyTradeoffs: [
        "Immediate pay bump versus forfeited unvested bonuses and higher relocation/commute expenses.",
      ],
      faqs: [
        { q: "Should I include forfeited current-job bonus?", a: "Yes — add any forfeited bonus or notice buyout into 'Joining / Relocation / Notice Cost' for an accurate break-even month." },
      ],
    },
    calculate: calculateJobSwitch,
  },
  {
    id: "career-break-simulator",
    slug: "career-break-simulator",
    category: "career",
    title: "Career Break Simulator",
    shortTitle: "Career Break",
    tagline: "Test whether your liquid savings survive a planned sabbatical plus job-search buffer and see recovery time.",
    description:
      "Simulate taking 1 to 18 months off for rest, travel, caregiving, or upskilling, including re-entry job search time, emergency expenses, total break cost, and savings recovery timeline.",
    featured: false,
    popular: true,
    defaultHorizon: 24,
    supportedHorizons: [6, 12, 24, 36],
    inputs: [
      { key: "currentSavings", label: "Existing Liquid Savings", type: "currency", unit: "{currency}", min: 0, max: 100000000, step: 10000, defaultValue: 600000, required: true, group: "Reserves & Income", tooltip: "Cash and liquid funds dedicated to funding the break." },
      { key: "currentNetMonthlyIncome", label: "Current Net Monthly Salary", type: "currency", unit: "{currency}/mo", min: 0, max: 5000000, step: 2000, defaultValue: 85000, required: true, group: "Reserves & Income", tooltip: "Monthly after-tax income paused during the break." },
      { key: "monthlyLivingExpenses", label: "Monthly Living Expenses", type: "currency", unit: "{currency}/mo", min: 1000, max: 5000000, step: 2000, defaultValue: 45000, required: true, group: "Reserves & Income", tooltip: "Essential monthly rent, food, EMIs, insurance, and bills." },
      { key: "breakMonths", label: "Planned Break Duration", type: "integer", unit: "mos", min: 1, max: 18, step: 1, defaultValue: 6, required: true, group: "Break Plan", tooltip: "Months intentionally away from paid work." },
      { key: "jobSearchBufferMonths", label: "Job Search Duration", type: "integer", unit: "mos", min: 0, max: 12, step: 1, defaultValue: 2, required: true, group: "Break Plan", tooltip: "Extra unpaid months budgeted to interview and receive your first paycheck." },
      { key: "oneTimeBreakCost", label: "Upfront / Emergency Break Reserve", type: "currency", unit: "{currency}", min: 0, max: 10000000, step: 5000, defaultValue: 50000, required: true, group: "Break Plan", tooltip: "Upfront travel, relocation, course, or emergency buffer costs." },
      { key: "monthlyBreakExtraCost", label: "Extra Monthly Break Spend", type: "currency", unit: "{currency}/mo", min: 0, max: 1000000, step: 1000, defaultValue: 8000, required: true, group: "Break Plan", tooltip: "Additional monthly spend during the break (e.g. self-paid health cover or travel)." },
      { key: "postBreakIncomeChangePct", label: "Expected Return-to-Work Pay Change", type: "percentage", unit: "%", min: -50, max: 100, step: 1, defaultValue: 0, required: true, group: "Re-entry & Macro", tooltip: "Expected % salary change upon returning to work (negative if stepping down, positive if upskilled)." },
      { key: "savingsYieldPct", label: "Savings Account Yield", type: "percentage", unit: "%/yr", min: 0, max: 20, step: 0.5, defaultValue: 5, required: true, group: "Re-entry & Macro", tooltip: "Annual interest earned on remaining liquid savings." },
      { key: "inflationPct", label: "Annual Inflation", type: "percentage", unit: "%/yr", min: 0, max: 25, step: 0.5, defaultValue: 6, required: true, group: "Re-entry & Macro", tooltip: "Used to deflate ending savings into constant purchasing power." },
    ],
    presets: {
      conservative: {
        label: "Conservative",
        description: "Longer 4-month job search and 10% lower re-entry pay.",
        overrides: { jobSearchBufferMonths: 4, postBreakIncomeChangePct: -10, monthlyBreakExtraCost: 12000 },
      },
      moderate: {
        label: "Moderate",
        description: "6-month break, 2-month search buffer, and flat re-entry salary.",
        overrides: { breakMonths: 6, jobSearchBufferMonths: 2, postBreakIncomeChangePct: 0, monthlyBreakExtraCost: 8000 },
      },
      optimistic: {
        label: "Optimistic",
        description: "Fast 1-month search and 15% salary uplift after break.",
        overrides: { jobSearchBufferMonths: 1, postBreakIncomeChangePct: 15, monthlyBreakExtraCost: 4000 },
      },
    },
    assumptions: [
      { title: "Required Fund Formula", detail: "Required Break Fund equals upfront/emergency costs plus all living and extra spend across break + search months." },
      { title: "Constant Living Burn", detail: "Monthly living expenses remain steady across the horizon." },
    ],
    excludedCosts: [
      "Loss of employer-provided health insurance if not added to Extra Monthly Break Spend",
      "Foregone retirement matching or long-term compounding beyond horizon",
    ],
    riskFactors: [
      { title: "Extended Hiring Freeze", description: "Each additional unpaid month costs full living burn and delays savings recovery.", severity: "high" },
    ],
    limitations: [
      "Assumes uninterrupted post-break employment once hired.",
    ],
    methodology: {
      summary: "Simulates monthly cash balances across unpaid break + search months versus continuous employment, computing total break cost, required emergency reserve, trough balance, and recovery month.",
      formulaNotes: [
        "Total Break Cost = Upfront + (MonthlyExtra × BreakMos) + (Salary × UnpaidMos)",
        "Balance_m = Balance_{m-1} × (1 + Yield/12) + Income_m - LivingExp - BreakExtra_m",
      ],
      nominalVsRealNote: "Reports both nominal ending balance and inflation-adjusted real reserve.",
    },
    educationalGuide: {
      whatItCalculates: "Whether your savings cover a planned career break plus job search, total opportunity cost, and how long recovery takes.",
      whenToUse: "Before submitting notice for a sabbatical, caregiving break, or full-time study period.",
      keyTradeoffs: [
        "Mental renewal, caregiving, or career pivot focus versus direct cash drawdown and foregone salary.",
      ],
      faqs: [
        { q: "Why model a job-search buffer?", a: "Even if you plan a 6-month break, interviewing and onboarding often take 1–3 additional unpaid months before your first paycheck arrives." },
      ],
    },
    calculate: calculateCareerBreak,
  },
  {
    id: "skill-learning-investment",
    slug: "skill-learning-investment",
    category: "career",
    title: "Skill Learning Investment Simulator",
    shortTitle: "Skill Learning ROI",
    tagline: "Compare paid training against self-study alternatives, including study-hour opportunity cost and payback.",
    description:
      "Measure tuition, equipment, study hours per week, and foregone income against user-assumed salary uplift over 6 to 36 months. Salary gains are modeled strictly as user-defined assumptions, not guarantees.",
    featured: false,
    popular: false,
    defaultHorizon: 24,
    supportedHorizons: [6, 12, 24, 36],
    inputs: [
      { key: "courseFee", label: "Course / Training Fee", type: "currency", unit: "{currency}", min: 0, max: 10000000, step: 2000, defaultValue: 60000, required: true, group: "Program Cost", tooltip: "Total tuition, bootcamp, or certification program cost." },
      { key: "toolsAndExamCost", label: "Equipment, Books & Exam Fees", type: "currency", unit: "{currency}", min: 0, max: 2000000, step: 1000, defaultValue: 10000, required: true, group: "Program Cost", tooltip: "Additional exam vouchers, hardware, or software licenses." },
      { key: "alternativeLearningCost", label: "Alternative Self-Study Cost", type: "currency", unit: "{currency}", min: 0, max: 2000000, step: 1000, defaultValue: 6000, required: true, group: "Program Cost", tooltip: "Estimated cost of a lower-cost self-study or open-resource route for comparison." },
      { key: "studyMonths", label: "Learning Duration", type: "integer", unit: "mos", min: 1, max: 18, step: 1, defaultValue: 3, required: true, group: "Time & Opportunity Cost", tooltip: "Months required before the new skill starts generating higher income." },
      { key: "studyHoursPerWeek", label: "Study Hours / Week", type: "number", unit: "hrs/wk", min: 1, max: 60, step: 1, defaultValue: 10, required: true, group: "Time & Opportunity Cost", tooltip: "Weekly time commitment dedicated to coursework and practice." },
      { key: "studyHourOpportunityValue", label: "Study Hour Opportunity Value", type: "currency", unit: "{currency}/hr", min: 0, max: 50000, step: 50, defaultValue: 0, required: true, group: "Time & Opportunity Cost", tooltip: "Optional hourly value placed on personal leisure or side-work hours used for study (0 if purely evening study)." },
      { key: "monthlyForegoneIncome", label: "Foregone Monthly Cash Income", type: "currency", unit: "{currency}/mo", min: 0, max: 2000000, step: 2000, defaultValue: 0, required: true, group: "Time & Opportunity Cost", tooltip: "Direct salary or freelance income sacrificed each month while studying." },
      { key: "currentMonthlyNet", label: "Current Monthly Net Salary", type: "currency", unit: "{currency}/mo", min: 1000, max: 5000000, step: 2000, defaultValue: 65000, required: true, group: "Assumed Uplift (Not Guaranteed)", tooltip: "Current net monthly earnings baseline." },
      { key: "expectedUpliftPct", label: "Assumed Salary Increase %", type: "percentage", unit: "%", min: 0, max: 200, step: 1, defaultValue: 20, required: true, group: "Assumed Uplift (Not Guaranteed)", tooltip: "User-defined assumption of percentage salary increase after completing training (not guaranteed)." },
      { key: "monthlyOngoingCost", label: "Ongoing Tool / Renewal Cost", type: "currency", unit: "{currency}/mo", min: 0, max: 200000, step: 500, defaultValue: 500, required: true, group: "Assumed Uplift (Not Guaranteed)", tooltip: "Recurring subscriptions or continuing education costs." },
      { key: "inflationPct", label: "Annual Inflation", type: "percentage", unit: "%/yr", min: 0, max: 25, step: 0.5, defaultValue: 6, required: true, group: "Assumed Uplift (Not Guaranteed)", tooltip: "Used to express cumulative net gain in today's money." },
    ],
    presets: {
      conservative: {
        label: "Conservative",
        description: "Modest 10% assumed uplift, 4-month duration, and non-zero study-time cost.",
        overrides: { expectedUpliftPct: 10, studyMonths: 4, monthlyOngoingCost: 1000, studyHourOpportunityValue: 200 },
      },
      moderate: {
        label: "Moderate",
        description: "20% assumed pay uplift after 3 months of evening/weekend study.",
        overrides: { expectedUpliftPct: 20, studyMonths: 3, monthlyForegoneIncome: 0, studyHourOpportunityValue: 0 },
      },
      optimistic: {
        label: "Optimistic",
        description: "35% assumed role-jump uplift within 2 months of study.",
        overrides: { expectedUpliftPct: 35, studyMonths: 2, monthlyForegoneIncome: 0, studyHourOpportunityValue: 0 },
      },
    },
    assumptions: [
      { title: "Assumed Salary Increase", detail: "Expected salary increases are strictly user-defined assumptions, not guaranteed career outcomes." },
      { title: "Post-Study Timing", detail: "Assumed income uplift begins in month studyMonths + 1." },
    ],
    excludedCosts: [
      "Student loan interest if tuition is financed",
      "Employer hiring market cycles that delay job switching",
    ],
    riskFactors: [
      { title: "Delayed Role Transition", description: "Certificates alone rarely raise pay without a project portfolio, internal promotion, or job switch.", severity: "high" },
    ],
    limitations: [
      "Measures financial payback only under user-entered uplift assumptions; does not guarantee job placement.",
    ],
    methodology: {
      summary: "Sums direct tuition, equipment, foregone cash, and study-hour opportunity value, then tracks cumulative assumed net pay uplift against both the paid program and a lower-cost self-study alternative.",
      formulaNotes: [
        "Total Investment = Tuition + Equipment + (StudyMos × ForegoneCash) + (StudyHours × OppRate)",
        "ROI% = (Net Gain Net of Study-Time Cost / Total Investment) × 100",
      ],
      nominalVsRealNote: "Outputs both nominal net ROI and inflation-adjusted real gain.",
    },
    educationalGuide: {
      whatItCalculates: "How many months it takes for a course or certification to pay back its cash and time investment compared to self-study.",
      whenToUse: "When deciding between a paid bootcamp, degree module, or self-paced learning.",
      keyTradeoffs: [
        "Upfront tuition and study hours versus uncertain but compounding earning power.",
      ],
      faqs: [
        { q: "Are the projected salary gains guaranteed?", a: "No. Every salary increase percentage is strictly your assumption to test break-even sensitivity." },
      ],
    },
    calculate: calculateSkillInvestment,
  },
  {
    id: "salary-growth-scenario",
    slug: "salary-growth-scenario",
    category: "career",
    title: "Salary Growth Scenario Simulator",
    shortTitle: "Salary Growth",
    tagline: "Project annual earnings, promotions, and inflation-adjusted purchasing power over 1 to 5 years.",
    description:
      "Project salary by year, cumulative earnings, bonuses, promotion bumps, and real purchasing power under Conservative, Moderate, and Optimistic assumptions.",
    featured: false,
    popular: false,
    defaultHorizon: 24,
    supportedHorizons: [12, 24, 36, 60],
    inputs: [
      { key: "startingMonthlyNet", label: "Current Monthly Net Salary", type: "currency", unit: "{currency}/mo", min: 1000, max: 10000000, step: 2000, defaultValue: 70000, required: true, group: "Compensation", tooltip: "Current monthly take-home salary." },
      { key: "annualRaisePct", label: "Annual Increment %", type: "percentage", unit: "%/yr", min: 0, max: 50, step: 0.5, defaultValue: 8, required: true, group: "Compensation", tooltip: "Yearly base pay increase applied every 12 months." },
      { key: "annualBonusPct", label: "Annual Bonus (% of Annual Pay)", type: "percentage", unit: "%", min: 0, max: 100, step: 1, defaultValue: 10, required: true, group: "Compensation", tooltip: "Year-end performance bonus paid every 12th month." },
      { key: "expectedPromotionsCount", label: "Expected Promotions in Horizon", type: "integer", unit: "promos", min: 0, max: 4, step: 1, defaultValue: 1, required: true, group: "Promotion & Macro", tooltip: "Number of promotions expected across the simulation duration." },
      { key: "promotionBumpPct", label: "Promotion Salary Increase", type: "percentage", unit: "%", min: 0, max: 100, step: 1, defaultValue: 18, required: true, group: "Promotion & Macro", tooltip: "Step increase upon each promotion." },
      { key: "promotionMonth", label: "First Promotion Month (0 = None)", type: "integer", unit: "mos", min: 0, max: 60, step: 1, defaultValue: 14, required: true, group: "Promotion & Macro", tooltip: "Month in which the first promotion raise takes effect." },
      { key: "savingsRatePct", label: "Net Savings Rate", type: "percentage", unit: "%", min: 0, max: 90, step: 1, defaultValue: 25, required: true, group: "Promotion & Macro", tooltip: "Share of net pay + bonuses saved each month." },
      { key: "inflationPct", label: "Annual Inflation Rate", type: "percentage", unit: "%/yr", min: 0, max: 25, step: 0.5, defaultValue: 6, required: true, group: "Promotion & Macro", tooltip: "Annual price inflation eroding nominal purchasing power." },
    ],
    presets: {
      conservative: {
        label: "Conservative",
        description: "Modest 5% raises, 0 promotions, and 7% inflation.",
        overrides: { annualRaisePct: 5, expectedPromotionsCount: 0, promotionBumpPct: 0, promotionMonth: 0, inflationPct: 7 },
      },
      moderate: {
        label: "Moderate",
        description: "8% annual raises with 1 promotion bump of 18% at month 14.",
        overrides: { annualRaisePct: 8, expectedPromotionsCount: 1, promotionBumpPct: 18, promotionMonth: 14, inflationPct: 6 },
      },
      optimistic: {
        label: "Optimistic",
        description: "12% raises, 2 promotions, and 30% savings rate.",
        overrides: { annualRaisePct: 12, expectedPromotionsCount: 2, promotionBumpPct: 22, promotionMonth: 10, savingsRatePct: 30 },
      },
    },
    assumptions: [
      { title: "Compound Raises", detail: "Appraisal raises step up every 12 months; expected promotions apply at spaced intervals starting from promotionMonth." },
    ],
    excludedCosts: [
      "Tax-bracket creep that can reduce net percentage gain at higher income tiers",
    ],
    riskFactors: [
      { title: "Silent Real-Wage Erosion", description: "When raises lag inflation, nominal pay rises while actual lifestyle affordability falls.", severity: "medium" },
    ],
    limitations: [
      "Does not model investment returns on accumulated savings (focuses on income & savings capacity).",
    ],
    methodology: {
      summary: "Projects nominal monthly and annual pay and deflates by (1 + inflation)^(m/12) to highlight real purchasing power alongside cumulative savings.",
      formulaNotes: [
        "Real Pay_m = Nominal Pay_m / (1 + Inflation%)^(m/12)",
      ],
      nominalVsRealNote: "Explicitly charts both nominal salary and constant-currency real salary.",
    },
    educationalGuide: {
      whatItCalculates: "Projected salary by year, cumulative earnings, real purchasing power after inflation, and savings capacity.",
      whenToUse: "During multi-year career planning or evaluating appraisal and promotion trajectories.",
      keyTradeoffs: [
        "Predictable internal increments versus external job-hop step-ups.",
      ],
      faqs: [
        { q: "Why track real salary instead of nominal salary?", a: "An 8% raise during 6% inflation is only ~1.9% real purchasing-power growth." },
      ],
    },
    calculate: calculateSalaryGrowth,
  },
  {
    id: "full-time-vs-part-time",
    slug: "full-time-vs-part-time",
    category: "career",
    title: "Full-time vs Part-time Work Simulator",
    shortTitle: "Full-time vs Part-time",
    tagline: "Compare full-time net salary against part-time hourly earnings, taxes, expenses, and freed hours.",
    description:
      "Quantify monthly net income, annual earnings, effective hourly pay, net savings, and reclaimed hours when switching to part-time work.",
    featured: false,
    popular: false,
    defaultHorizon: 12,
    supportedHorizons: [3, 6, 12, 24],
    inputs: [
      { key: "fullTimeMonthlyNet", label: "Full-Time Monthly Net Pay", type: "currency", unit: "{currency}/mo", min: 1000, max: 5000000, step: 2000, defaultValue: 85000, required: true, group: "Full-Time Baseline", tooltip: "Current monthly net take-home pay working full-time." },
      { key: "fullTimeHoursPerWeek", label: "Full-Time Hours / Week", type: "number", unit: "hrs/wk", min: 20, max: 80, step: 1, defaultValue: 42, required: true, group: "Full-Time Baseline", tooltip: "Actual weekly hours worked in your full-time role." },
      { key: "partTimeHoursPerWeek", label: "Part-Time Hours / Week", type: "number", unit: "hrs/wk", min: 4, max: 40, step: 1, defaultValue: 24, required: true, group: "Part-Time Plan", tooltip: "Target weekly hours in a part-time schedule." },
      { key: "partTimeHourlyRate", label: "Part-Time Hourly Gross Rate", type: "currency", unit: "{currency}/hr", min: 50, max: 100000, step: 50, defaultValue: 600, required: true, group: "Part-Time Plan", tooltip: "Gross hourly pay rate in the part-time role." },
      { key: "effectiveTaxPct", label: "Part-Time Effective Tax Rate", type: "percentage", unit: "%", min: 0, max: 50, step: 1, defaultValue: 10, required: true, group: "Part-Time Plan", tooltip: "Effective tax rate on part-time gross income (often lower due to progressive brackets)." },
      { key: "monthlyLivingExpenses", label: "Baseline Monthly Living Expenses", type: "currency", unit: "{currency}/mo", min: 0, max: 5000000, step: 1000, defaultValue: 35000, required: true, group: "Expenses & Offsets", tooltip: "Baseline monthly household living expenses." },
      { key: "monthlyChildcareOrCommuteSaved", label: "Commute / Childcare Saved", type: "currency", unit: "{currency}/mo", min: 0, max: 500000, step: 500, defaultValue: 9000, required: true, group: "Expenses & Offsets", tooltip: "Monthly expenses eliminated by working fewer days or remotely." },
      { key: "sideProjectMonthlyNet", label: "Additional Side Income (Net)", type: "currency", unit: "{currency}/mo", min: 0, max: 2000000, step: 1000, defaultValue: 12000, required: true, group: "Expenses & Offsets", tooltip: "Optional monthly net earnings from freed time (set 0 if using freed hours for rest/family/study)." },
      { key: "benefitsReductionMonthly", label: "Lost Benefits Value / Mo", type: "currency", unit: "{currency}/mo", min: 0, max: 500000, step: 500, defaultValue: 4000, required: true, group: "Expenses & Offsets", tooltip: "Monthly value of prorated or lost health/retirement benefits." },
      { key: "inflationPct", label: "Annual Inflation", type: "percentage", unit: "%/yr", min: 0, max: 25, step: 0.5, defaultValue: 6, required: true, group: "Expenses & Offsets", tooltip: "Used to compute inflation-adjusted real difference." },
    ],
    presets: {
      conservative: {
        label: "Conservative",
        description: "Lower hourly rate, no side income, and higher lost benefits.",
        overrides: { partTimeHourlyRate: 500, sideProjectMonthlyNet: 0, benefitsReductionMonthly: 6000 },
      },
      moderate: {
        label: "Moderate",
        description: "24 hrs/wk at ₹600/hr with commute/childcare savings and modest side earnings.",
        overrides: { partTimeHourlyRate: 600, sideProjectMonthlyNet: 12000, monthlyChildcareOrCommuteSaved: 9000 },
      },
      optimistic: {
        label: "Optimistic",
        description: "Higher ₹850/hr part-time rate plus strong side consulting.",
        overrides: { partTimeHoursPerWeek: 28, partTimeHourlyRate: 850, sideProjectMonthlyNet: 22000 },
      },
    },
    assumptions: [
      { title: "Tax Bracket Advantage", detail: "Lower gross income in part-time work can sit in a lower effective tax bracket." },
    ],
    excludedCosts: [
      "Potentially slower promotion velocity or smaller bonus eligibility on a part-time track",
    ],
    riskFactors: [
      { title: "Workload Compression", description: "Expecting full-time deliverables within part-time hours erodes effective hourly pay.", severity: "medium" },
    ],
    limitations: [
      "Models steady monthly earnings without seasonal freelance fluctuations.",
    ],
    methodology: {
      summary: "Compares full-time net pay and effective hourly rate against part-time hourly net pay plus avoided expenses and optional side income minus lost benefits.",
      formulaNotes: [
        "Part-Time Effective = (Hours × 4.33 × Rate × (1 - Tax%)) + ExpenseSaved + SideIncome - BenefitsLost",
      ],
      nominalVsRealNote: "Cumulative delta is reported in both nominal and real inflation-adjusted currency.",
    },
    educationalGuide: {
      whatItCalculates: "Monthly net income, annual earnings, effective hourly pay, and reclaimed hours when moving to part-time work.",
      whenToUse: "When negotiating reduced hours, flexible caregiving schedules, or transitioning gradually into independent projects.",
      keyTradeoffs: [
        "Monthly cashflow surplus versus reclaimed weekly hours for health, family, or independent projects.",
      ],
      faqs: [
        { q: "Why enter Commute/Childcare Saved?", a: "Cutting 2 office days a week often eliminates significant fuel, transit, meal, and daycare bills." },
      ],
    },
    calculate: calculateFullTimeVsPartTime,
  },
];
