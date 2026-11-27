import { roundCurrency, roundTo, safeDivide, adjustForInflation } from "@/utils/math";
import { resolveHorizon, sentimentFromDelta, createMonthLabel, curToken, scurToken } from "@/engines/helpers";

const WEEKS_PER_MONTH = 4.33;

/**
 * Compares salaried employment vs independent freelancing over the selected horizon.
 */
export function calculateJobVsFreelance(inputs, options = {}) {
  const horizon = resolveHorizon(options.horizonMonths, 12);
  const {
    monthlyGrossSalary,
    employerBenefitsValue,
    annualRaisePct,
    salariedTaxPct,
    hourlyRate,
    billableHoursPerWeek,
    utilizationPct,
    rampUpMonths,
    monthlyBusinessExpenses,
    selfPaidBenefitsCost,
    freelanceTaxPct,
    inflationPct,
  } = inputs;

  let cumulativeJob = 0;
  let cumulativeFreelance = 0;
  let crossoverMonth = null;
  let lastMonthHours = 0;
  const timeline = [];

  for (let m = 1; m <= horizon; m += 1) {
    const yearIndex = Math.floor((m - 1) / 12);
    const raiseMultiplier = Math.pow(1 + annualRaisePct / 100, yearIndex);
    const jobGross = monthlyGrossSalary * raiseMultiplier;
    const jobNetCash = jobGross * (1 - salariedTaxPct / 100);
    const jobMonthlyTotal = roundCurrency(jobNetCash + employerBenefitsValue);

    const rampFactor = rampUpMonths > 0 && m <= rampUpMonths ? m / (rampUpMonths + 1) : 1;
    const effectiveHours = billableHoursPerWeek * WEEKS_PER_MONTH * (utilizationPct / 100) * rampFactor;
    lastMonthHours = effectiveHours;
    const freelanceGross = effectiveHours * hourlyRate;
    const taxableFreelance = Math.max(0, freelanceGross - monthlyBusinessExpenses);
    const freelanceTax = taxableFreelance * (freelanceTaxPct / 100);
    const freelanceMonthlyNet = roundCurrency(
      freelanceGross - monthlyBusinessExpenses - selfPaidBenefitsCost - freelanceTax
    );

    cumulativeJob = roundCurrency(cumulativeJob + jobMonthlyTotal);
    cumulativeFreelance = roundCurrency(cumulativeFreelance + freelanceMonthlyNet);

    if (crossoverMonth === null && cumulativeFreelance > cumulativeJob) {
      crossoverMonth = m;
    }

    timeline.push({
      month: m,
      label: createMonthLabel(m),
      salariedCumulative: cumulativeJob,
      freelanceCumulative: cumulativeFreelance,
      salariedMonthly: jobMonthlyTotal,
      freelanceMonthly: freelanceMonthlyNet,
    });
  }

  const netDelta = roundCurrency(cumulativeFreelance - cumulativeJob);
  const realDelta = adjustForInflation(netDelta, inflationPct, horizon);
  const lastPoint = timeline[timeline.length - 1];
  const steadyFreelanceHours = billableHoursPerWeek * WEEKS_PER_MONTH * (utilizationPct / 100);
  const effectiveFreelanceHourly = safeDivide(lastPoint.freelanceMonthly, lastMonthHours, 0);

  const steadyJobTotal = monthlyGrossSalary * (1 - salariedTaxPct / 100) + employerBenefitsValue;
  const taxKeepRatio = Math.max(0.05, 1 - freelanceTaxPct / 100);
  const requiredNetBeforeTax = steadyJobTotal + selfPaidBenefitsCost;
  const requiredGross = safeDivide(requiredNetBeforeTax, taxKeepRatio, 0) + monthlyBusinessExpenses;
  const breakEvenHourlyRate =
    steadyFreelanceHours > 0 ? roundCurrency(safeDivide(requiredGross, steadyFreelanceHours, 0)) : 0;

  const sentiment = sentimentFromDelta(netDelta);
  const winner = netDelta >= 0 ? "Freelancing" : "Salaried Job";

  return {
    valid: true,
    errors: {},
    primaryOutcome: {
      label: `${horizon}-Month Net Advantage (${winner})`,
      value: netDelta,
      format: "signedCurrency",
      sublabel: `Freelancing minus salaried total compensation (real inflation-adjusted delta: ${scurToken(realDelta)})`,
      sentiment,
    },
    secondaryMetrics: [
      {
        id: "freelance_cum",
        label: `Freelance ${horizon}m Net`,
        value: cumulativeFreelance,
        format: "currency",
        sentiment: cumulativeFreelance >= 0 ? "positive" : "negative",
      },
      {
        id: "job_cum",
        label: `Salaried ${horizon}m Total`,
        value: cumulativeJob,
        format: "currency",
        sentiment: "neutral",
      },
      {
        id: "breakeven_rate",
        label: "Break-Even Hourly Rate",
        value: breakEvenHourlyRate,
        format: "currency",
        hint:
          steadyFreelanceHours > 0
            ? "Minimum billable hourly rate needed at steady utilization to match salaried value"
            : "Increase utilization above 0% to compute a finite break-even hourly rate",
        sentiment: steadyFreelanceHours > 0 && hourlyRate >= breakEvenHourlyRate ? "positive" : "warning",
      },
      {
        id: "effective_hourly",
        label: `Month ${horizon} Net Hourly`,
        value: roundCurrency(effectiveFreelanceHourly),
        format: "currency",
        sentiment: effectiveFreelanceHourly > 0 ? "neutral" : "warning",
      },
    ],
    comparisonOptions: {
      optionAName: "Salaried Employment",
      optionBName: "Independent Freelancing",
      optionAValue: cumulativeJob,
      optionBValue: cumulativeFreelance,
      delta: netDelta,
      format: "currency",
      summary:
        netDelta >= 0
          ? `Freelancing leads by ${curToken(netDelta)} over ${horizon} months.`
          : `Staying salaried leads by ${curToken(Math.abs(netDelta))} over ${horizon} months.`,
    },
    timeline,
    chartConfig: {
      type: "area",
      title: `Cumulative Net Compensation (${horizon} Months)`,
      description: `Tracks cumulative after-tax earnings plus benefits for salaried employment versus net freelance take-home after business expenses and self-paid insurance.`,
      series: [
        { key: "salariedCumulative", label: "Salaried Cumulative", colorToken: "secondary", format: "currency" },
        { key: "freelanceCumulative", label: "Freelance Cumulative", colorToken: "primary", format: "currency" },
      ],
      barData: [
        { name: "Salaried Total", value: cumulativeJob },
        { name: "Freelance Net", value: cumulativeFreelance },
      ],
    },
    outcomes: {
      positive: [
        netDelta > 0
          ? `Freelancing generates higher cumulative net earnings once utilization reaches ${utilizationPct}%.`
          : `Salaried employment delivers predictable cashflow and employer-funded benefits worth ${curToken(employerBenefitsValue)}/mo.`,
        `Month ${horizon} net freelance monthly income reaches ${curToken(lastPoint.freelanceMonthly)} after taxes and expenses.`,
      ],
      negative: [
        rampUpMonths > 0
          ? `First ${rampUpMonths} month(s) experience lower client volume during pipeline ramp-up.`
          : "No ramp-up buffer modeled; immediate client billing is assumed.",
        `Self-paid benefits (${curToken(selfPaidBenefitsCost)}/mo) and business overhead (${curToken(monthlyBusinessExpenses)}/mo) reduce take-home pay every month regardless of billing.`,
      ],
    },
    insights: {
      whatChanged: `${winner} comes out ahead by ${curToken(Math.abs(netDelta))} over ${horizon} months (real purchasing-power delta: ${scurToken(realDelta)}).`,
      whyChanged:
        crossoverMonth !== null
          ? `Freelancing surpasses salaried cumulative earnings in month ${crossoverMonth} after clearing the ${rampUpMonths}-month ramp-up period.`
          : netDelta < 0
            ? `At ${utilizationPct}% utilization (${roundTo(steadyFreelanceHours, 1)} billable hrs/mo), freelance net income remains below salaried net pay plus benefits.`
            : `Your hourly rate exceeds the ${curToken(breakEvenHourlyRate)} break-even threshold from month 1.`,
      biggestRisk:
        "Client utilization drops below your modeled rate — losing 15 percentage points of utilization eliminates roughly one-fifth of freelance gross revenue while fixed expenses continue.",
      mainTradeoff:
        "Higher upside and schedule autonomy as a freelancer versus paid leave, predictable monthly deposits, and employer benefits in a salaried role.",
      sensitiveAssumptions: [
        `Billable utilization (${utilizationPct}%)`,
        `Hourly rate vs break-even rate (${curToken(breakEvenHourlyRate)}/hr)`,
        `Client ramp-up duration (${rampUpMonths} mos)`,
      ],
    },
    formulaBreakdown: [
      { label: "Salaried Monthly Net + Benefits", value: roundCurrency(steadyJobTotal), format: "currency" },
      { label: "Steady Billable Hours / Month", value: roundTo(steadyFreelanceHours, 1), format: "number" },
      { label: "Break-Even Billable Rate / Hr", value: breakEvenHourlyRate, format: "currency" },
      { label: "Real (Inflation-Adjusted) Delta", value: realDelta, format: "signedCurrency" },
    ],
  };
}
