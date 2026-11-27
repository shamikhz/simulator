import { roundCurrency, roundTo, safeDivide } from "@/utils/math";
import { resolveHorizon, sentimentFromDelta, createMonthLabel, curToken } from "@/engines/helpers";

const WEEKS_PER_MONTH = 4.33;

/**
 * Compares hiring a full-time employee vs outsourcing to contractors/agencies.
 * Accounts for recruiting, equipment, training, loaded payroll, ramp-up backfill, and management overhead.
 */
export function calculateHiringVsOutsourcing(inputs, options = {}) {
  const horizon = resolveHorizon(options.horizonMonths, 12);
  const {
    employeeMonthlySalary,
    employerOverheadPct,
    recruitingAndEquipmentCost,
    trainingCost = 0,
    rampUpMonths,
    rampUpProductivityPct,
    weeklyWorkloadHours,
    contractorHourlyRate,
    managementHourlyValue,
    monthlyManagementHoursDiff,
  } = inputs;

  const monthlyEmployeeLoadedCost = roundCurrency(
    employeeMonthlySalary * (1 + employerOverheadPct / 100)
  );
  const upfrontHiringTotal = roundCurrency(recruitingAndEquipmentCost + trainingCost);
  const fullMonthlyCapacityHours = 40 * WEEKS_PER_MONTH;
  const neededMonthlyHours = weeklyWorkloadHours * WEEKS_PER_MONTH;

  let cumHireCost = upfrontHiringTotal;
  let cumRampBackfillCost = 0;
  let cumOutsourceCost = 0;
  let totalDeliveredEmployeeHours = 0;
  const timeline = [];

  for (let m = 1; m <= horizon; m += 1) {
    const isRamping = rampUpMonths > 0 && m <= rampUpMonths;
    const prodFactor = isRamping ? rampUpProductivityPct / 100 : 1;
    const effectiveEmployeeHours = Math.min(neededMonthlyHours, fullMonthlyCapacityHours * prodFactor);
    const uncoveredHours = Math.max(0, neededMonthlyHours - effectiveEmployeeHours);
    const rampBackfill = isRamping ? roundCurrency(uncoveredHours * contractorHourlyRate) : 0;

    totalDeliveredEmployeeHours += effectiveEmployeeHours;
    cumRampBackfillCost = roundCurrency(cumRampBackfillCost + rampBackfill);

    const employeeMonthlyCost = roundCurrency(monthlyEmployeeLoadedCost + rampBackfill);
    const outsourceMonthlyCost = roundCurrency(
      neededMonthlyHours * contractorHourlyRate + monthlyManagementHoursDiff * managementHourlyValue
    );

    cumHireCost = roundCurrency(cumHireCost + employeeMonthlyCost);
    cumOutsourceCost = roundCurrency(cumOutsourceCost + outsourceMonthlyCost);

    timeline.push({
      month: m,
      label: createMonthLabel(m),
      inHouseCumulativeCost: cumHireCost,
      outsourceCumulativeCost: cumOutsourceCost,
      effectiveProdPct: roundTo(prodFactor * 100, 0),
    });
  }

  const savingsWithOutsourcing = roundCurrency(cumHireCost - cumOutsourceCost);
  const effectiveHireCostPerProdHour = roundCurrency(
    safeDivide(cumHireCost, totalDeliveredEmployeeHours, 0)
  );
  const breakEvenWeeklyHours = roundTo(
    safeDivide(
      monthlyEmployeeLoadedCost - monthlyManagementHoursDiff * managementHourlyValue,
      contractorHourlyRate * WEEKS_PER_MONTH,
      0
    ),
    1
  );

  return {
    valid: true,
    errors: {},
    primaryOutcome: {
      label: `${horizon}-Month Cost Difference (In-House vs. Outsource)`,
      value: savingsWithOutsourcing,
      format: "signedCurrency",
      sublabel:
        savingsWithOutsourcing >= 0
          ? `Outsourcing saves ${curToken(savingsWithOutsourcing)} over ${horizon} months at ${weeklyWorkloadHours} hrs/wk`
          : `Hiring in-house saves ${curToken(Math.abs(savingsWithOutsourcing))} over ${horizon} months at ${weeklyWorkloadHours} hrs/wk`,
      sentiment: sentimentFromDelta(savingsWithOutsourcing),
    },
    secondaryMetrics: [
      {
        id: "hire_total",
        label: `In-House Total (${horizon}m)`,
        value: cumHireCost,
        format: "currency",
        hint: "Salary + benefits + recruiting + equipment + training + ramp backfill",
        sentiment: "neutral",
      },
      {
        id: "outsource_total",
        label: `Outsource Total (${horizon}m)`,
        value: cumOutsourceCost,
        format: "currency",
        sentiment: "neutral",
      },
      {
        id: "effective_hire_hr",
        label: "Effective In-House / Productive Hr",
        value: effectiveHireCostPerProdHour,
        format: "currency",
        hint: "Blended cost per delivered workload hour including ramp-up & training",
        sentiment: effectiveHireCostPerProdHour <= contractorHourlyRate ? "positive" : "warning",
      },
      {
        id: "crossover_hours",
        label: "Break-Even Workload",
        value: Math.max(0, breakEvenWeeklyHours),
        format: "number",
        hint: "Weekly hours above which full-time hire becomes cheaper per month",
        sentiment: weeklyWorkloadHours >= breakEvenWeeklyHours ? "warning" : "positive",
      },
    ],
    comparisonOptions: {
      optionAName: "Full-Time In-House Hire",
      optionBName: "External Outsourcing",
      optionAValue: cumHireCost,
      optionBValue: cumOutsourceCost,
      delta: savingsWithOutsourcing,
      format: "currency",
      summary:
        savingsWithOutsourcing >= 0
          ? `Outsourcing is ${curToken(savingsWithOutsourcing)} less expensive over ${horizon} months.`
          : `Hiring full-time is ${curToken(Math.abs(savingsWithOutsourcing))} less expensive over ${horizon} months.`,
    },
    timeline,
    chartConfig: {
      type: "line",
      title: `Cumulative Talent Cost: In-House Hire vs. Outsourcing (${horizon} Months)`,
      description: `Compares upfront recruiting, equipment, training, loaded monthly payroll, and ramp-up backfill against variable contractor billing for ${weeklyWorkloadHours} hrs/week.`,
      series: [
        { key: "inHouseCumulativeCost", label: "In-House Cumulative Cost", colorToken: "secondary", format: "currency" },
        { key: "outsourceCumulativeCost", label: "Outsource Cumulative Cost", colorToken: "primary", format: "currency" },
      ],
      barData: [
        { name: "In-House Total", value: cumHireCost },
        { name: "Outsource Total", value: cumOutsourceCost },
      ],
    },
    outcomes: {
      positive: [
        savingsWithOutsourcing >= 0
          ? `Outsourcing turns fixed payroll into flexible spend and saves ${curToken(savingsWithOutsourcing)}.`
          : `High ongoing workload (${weeklyWorkloadHours} hrs/wk) makes full-time hiring ${curToken(Math.abs(savingsWithOutsourcing))} cheaper.`,
        "Avoids multi-month ramp-up and training drag when specialized contractors already have domain tooling.",
      ],
      negative: [
        "Non-financial trade-off: contractors build less proprietary institutional knowledge and may juggle competing clients.",
        `In-house hiring locks in ${curToken(monthlyEmployeeLoadedCost)}/mo fixed overhead plus ${curToken(upfrontHiringTotal)} upfront regardless of demand dips.`,
      ],
    },
    insights: {
      whatChanged: `${savingsWithOutsourcing >= 0 ? "Outsourcing" : "Hiring in-house"} reduces ${horizon}-month spend by ${curToken(Math.abs(savingsWithOutsourcing))} (effective in-house cost: ${curToken(effectiveHireCostPerProdHour)}/hr).`,
      whyChanged: `At ${weeklyWorkloadHours} hrs/week vs the ${Math.max(0, breakEvenWeeklyHours)} hrs/wk crossover point, ${weeklyWorkloadHours < breakEvenWeeklyHours ? "variable contractor billing avoids paying for idle capacity" : "loaded salary spreads over enough hours to beat hourly contractor rates"}${cumRampBackfillCost > 0 ? `, while ${rampUpMonths}-month ramp-up adds ${curToken(cumRampBackfillCost)} in backfill` : ""}.`,
      biggestRisk:
        "Misjudging actual weekly demand or turnover — a failed hire after 6 months wastes recruiting, equipment, training, and ramp-up costs.",
      mainTradeoff:
        "Flexibility and zero fixed commitment (outsourcing) versus lower marginal cost at high utilization, stronger IP control, and team alignment (in-house).",
      sensitiveAssumptions: [
        `Weekly workload (${weeklyWorkloadHours} hrs/wk)`,
        `Contractor rate (${curToken(contractorHourlyRate)}/hr)`,
        `Ramp-up (${rampUpMonths} mos at ${rampUpProductivityPct}% output)`,
      ],
    },
    formulaBreakdown: [
      { label: "Loaded Employee Cost / Mo", value: monthlyEmployeeLoadedCost, format: "currency" },
      { label: "Upfront Recruit + Equip + Train", value: upfrontHiringTotal, format: "currency" },
      { label: "Ramp-Up Backfill Cost", value: cumRampBackfillCost, format: "currency" },
    ],
  };
}
