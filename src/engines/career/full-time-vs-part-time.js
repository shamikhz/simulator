import { roundCurrency, roundTo, safeDivide, adjustForInflation } from "@/utils/math";
import { resolveHorizon, sentimentFromDelta, createMonthLabel, curToken, scurToken } from "@/engines/helpers";

const WEEKS_PER_MONTH = 4.33;

/**
 * Compares full-time employment vs part-time hourly work + avoided expenses & optional side income.
 */
export function calculateFullTimeVsPartTime(inputs, options = {}) {
  const horizon = resolveHorizon(options.horizonMonths, 12);
  const {
    fullTimeMonthlyNet,
    fullTimeHoursPerWeek,
    partTimeHoursPerWeek,
    partTimeHourlyRate,
    effectiveTaxPct,
    monthlyLivingExpenses,
    monthlyChildcareOrCommuteSaved,
    sideProjectMonthlyNet,
    benefitsReductionMonthly,
    inflationPct,
  } = inputs;

  const ftMonthly = roundCurrency(fullTimeMonthlyNet);
  const ptMonthlyHours = partTimeHoursPerWeek * WEEKS_PER_MONTH;
  const ptGrossMonthly = roundCurrency(ptMonthlyHours * partTimeHourlyRate);
  const ptAfterTaxPay = roundCurrency(ptGrossMonthly * (1 - effectiveTaxPct / 100));
  const ptEffectiveNet = roundCurrency(
    ptAfterTaxPay + monthlyChildcareOrCommuteSaved + sideProjectMonthlyNet - benefitsReductionMonthly
  );

  const ftAnnualEarnings = roundCurrency(ftMonthly * 12);
  const ptAnnualEarnings = roundCurrency(ptEffectiveNet * 12);
  const monthlyDiff = roundCurrency(ptEffectiveNet - ftMonthly);
  const freedHoursPerWeek = Math.max(0, fullTimeHoursPerWeek - partTimeHoursPerWeek);
  const freedHoursPerMonth = roundTo(freedHoursPerWeek * WEEKS_PER_MONTH, 1);

  const ftHourly = safeDivide(ftMonthly, fullTimeHoursPerWeek * WEEKS_PER_MONTH, 0);
  const ptHourly = safeDivide(ptEffectiveNet, ptMonthlyHours, 0);

  const ftMonthlySavings = roundCurrency(ftMonthly - monthlyLivingExpenses);
  const ptMonthlySavings = roundCurrency(ptEffectiveNet - (monthlyLivingExpenses - monthlyChildcareOrCommuteSaved));

  let cumFt = 0;
  let cumPt = 0;
  const timeline = [];

  for (let m = 1; m <= horizon; m += 1) {
    cumFt = roundCurrency(cumFt + ftMonthly);
    cumPt = roundCurrency(cumPt + ptEffectiveNet);

    timeline.push({
      month: m,
      label: createMonthLabel(m),
      fullTimeCumulative: cumFt,
      partTimeCumulative: cumPt,
    });
  }

  const cumDelta = roundCurrency(cumPt - cumFt);
  const realDelta = adjustForInflation(cumDelta, inflationPct, horizon);

  return {
    valid: true,
    errors: {},
    primaryOutcome: {
      label: `${horizon}-Month Income Difference (Part-Time vs Full-Time)`,
      value: cumDelta,
      format: "signedCurrency",
      sublabel: `Part-time nets ${curToken(ptEffectiveNet)}/mo (${curToken(ptAnnualEarnings)}/yr) and frees ${freedHoursPerMonth} hrs/mo`,
      sentiment: sentimentFromDelta(cumDelta),
    },
    secondaryMetrics: [
      {
        id: "pt_monthly",
        label: "Part-Time Effective Monthly Net",
        value: ptEffectiveNet,
        format: "currency",
        sentiment: ptEffectiveNet >= monthlyLivingExpenses ? "positive" : "warning",
      },
      {
        id: "freed_hours",
        label: "Freed Time / Month",
        value: freedHoursPerMonth,
        format: "number",
        hint: "Hours reclaimed per month relative to full-time schedule",
        sentiment: "positive",
      },
      {
        id: "pt_hourly",
        label: "Part-Time Effective / Hr",
        value: roundCurrency(ptHourly),
        format: "currency",
        sentiment: ptHourly >= ftHourly ? "positive" : "warning",
      },
      {
        id: "ft_hourly",
        label: "Full-Time Effective / Hr",
        value: roundCurrency(ftHourly),
        format: "currency",
        sentiment: "neutral",
      },
    ],
    comparisonOptions: {
      optionAName: "Full-Time Annual Earnings",
      optionBName: "Part-Time Annual Effective",
      optionAValue: ftAnnualEarnings,
      optionBValue: ptAnnualEarnings,
      delta: roundCurrency(ptAnnualEarnings - ftAnnualEarnings),
      format: "currency",
      summary: `Part-time yields ${curToken(ptAnnualEarnings)}/yr vs ${curToken(ftAnnualEarnings)}/yr full-time while freeing ${roundTo(freedHoursPerMonth * 12, 0)} hours/yr.`,
    },
    timeline,
    chartConfig: {
      type: "area",
      title: `Cumulative Net Earnings: Full-Time vs. Part-Time (${horizon} Months)`,
      description: `Compares cumulative full-time net income against part-time hourly net pay adjusted for avoided commute/childcare costs, lost benefits, and side income.`,
      series: [
        { key: "fullTimeCumulative", label: "Full-Time Cumulative", colorToken: "secondary", format: "currency" },
        { key: "partTimeCumulative", label: "Part-Time Cumulative", colorToken: "primary", format: "currency" },
      ],
      barData: [
        { name: "Full-Time Annual", value: ftAnnualEarnings },
        { name: "Part-Time Annual", value: ptAnnualEarnings },
      ],
    },
    outcomes: {
      positive: [
        `Reclaims ${freedHoursPerWeek} hours every week (${roundTo(freedHoursPerMonth * horizon, 0)} hours over ${horizon} months).`,
        ptHourly >= ftHourly
          ? `Effective hourly return improves from ${curToken(ftHourly)}/hr to ${curToken(ptHourly)}/hr.`
          : `Commute/childcare savings of ${curToken(monthlyChildcareOrCommuteSaved)}/mo cushion the pay reduction.`,
      ],
      negative: [
        cumDelta < 0
          ? `Net cashflow drops by ${curToken(Math.abs(monthlyDiff))}/mo (${curToken(Math.abs(cumDelta))} over ${horizon} months).`
          : "Requires consistent secondary income or high part-time hourly rates to beat full-time pay.",
        "Part-time arrangements may slow promotion velocity or reduce employer retirement matching.",
      ],
    },
    insights: {
      whatChanged: `Stepping down to ${partTimeHoursPerWeek} hrs/week at ${curToken(partTimeHourlyRate)}/hr shifts cumulative net income by ${scurToken(cumDelta)} (real: ${scurToken(realDelta)}) over ${horizon} months.`,
      whyChanged: `After-tax part-time pay (${curToken(ptAfterTaxPay)}/mo) plus ${curToken(monthlyChildcareOrCommuteSaved)}/mo avoided costs and ${curToken(sideProjectMonthlyNet)}/mo side income leaves ${curToken(ptMonthlySavings)}/mo net savings vs ${curToken(ftMonthlySavings)}/mo full-time.`,
      biggestRisk:
        "Scope creep — working near full-time hours on a part-time contract without proportional compensation.",
      mainTradeoff:
        "Lower immediate cash surplus and potential career-track slowdown versus reclaimed weekly hours, lower burnout, and time for family or study.",
      sensitiveAssumptions: [
        `Part-time hourly rate (${curToken(partTimeHourlyRate)}/hr)`,
        `Avoided monthly expenses (${curToken(monthlyChildcareOrCommuteSaved)})`,
        `Side-project income (${curToken(sideProjectMonthlyNet)})`,
      ],
    },
    formulaBreakdown: [
      { label: "Part-Time After-Tax Pay / Mo", value: ptAfterTaxPay, format: "currency" },
      { label: "Full-Time Est. Monthly Savings", value: ftMonthlySavings, format: "signedCurrency" },
      { label: "Part-Time Est. Monthly Savings", value: ptMonthlySavings, format: "signedCurrency" },
    ],
  };
}
