import { roundCurrency, roundTo, safeDivide, adjustForInflation } from "@/utils/math";
import { resolveHorizon, sentimentFromDelta, createMonthLabel, curToken, scurToken } from "@/engines/helpers";

const WEEKS_PER_MONTH = 4.33;

/**
 * Models ROI and payback of investing in a new skill, course, or certification.
 */
export function calculateSkillInvestment(inputs, options = {}) {
  const horizon = resolveHorizon(options.horizonMonths, 24);
  const {
    courseFee,
    toolsAndExamCost,
    studyMonths,
    studyHoursPerWeek,
    studyHourOpportunityValue,
    monthlyForegoneIncome,
    currentMonthlyNet,
    expectedUpliftPct,
    monthlyOngoingCost,
    alternativeLearningCost,
    inflationPct,
  } = inputs;

  const directUpfrontTotal = roundCurrency(courseFee + toolsAndExamCost);
  const studyTimeOpportunityCost = roundCurrency(
    studyMonths * studyHoursPerWeek * WEEKS_PER_MONTH * studyHourOpportunityValue
  );
  const totalForegoneIncome = roundCurrency(studyMonths * monthlyForegoneIncome);
  const totalLearningInvestment = roundCurrency(
    directUpfrontTotal + totalForegoneIncome + studyTimeOpportunityCost
  );

  const expectedPostSkillMonthly = roundCurrency(currentMonthlyNet * (1 + expectedUpliftPct / 100));
  const monthlyGain = roundCurrency(expectedPostSkillMonthly - currentMonthlyNet);
  const netPostStudyLift = roundCurrency(monthlyGain - monthlyOngoingCost);

  let cumulativeNetGain = -directUpfrontTotal;
  let cumulativeNetWithStudyOpp = -(directUpfrontTotal + studyTimeOpportunityCost);
  let paybackMonth = null;
  const timeline = [];

  for (let m = 1; m <= horizon; m += 1) {
    const monthlyStudyOpp = m <= studyMonths ? studyHoursPerWeek * WEEKS_PER_MONTH * studyHourOpportunityValue : 0;
    const monthlyCashFlow = m <= studyMonths ? -monthlyForegoneIncome : netPostStudyLift;

    cumulativeNetGain = roundCurrency(cumulativeNetGain + monthlyCashFlow);
    cumulativeNetWithStudyOpp = roundCurrency(cumulativeNetWithStudyOpp + monthlyCashFlow - (m <= studyMonths ? 0 : 0));

    // Break-even evaluated on total cash investment; also adjust for study-time cost cleanly
    if (paybackMonth === null && cumulativeNetGain >= 0) {
      paybackMonth = m;
    }

    timeline.push({
      month: m,
      label: createMonthLabel(m),
      cumulativeNetRoi: cumulativeNetGain,
      alternativeSelfStudyNetRoi: roundCurrency(
        cumulativeNetGain + (courseFee - alternativeLearningCost) + monthlyStudyOpp * 0
      ),
      monthlyGain: monthlyCashFlow,
    });
  }

  const totalCashInvested = roundCurrency(directUpfrontTotal + totalForegoneIncome);
  const roiPct = totalLearningInvestment > 0 ? safeDivide(cumulativeNetWithStudyOpp, totalLearningInvestment, 0) * 100 : 0;
  const realNetGain = adjustForInflation(cumulativeNetGain, inflationPct, horizon);
  const totalAdditionalIncome = roundCurrency(Math.max(0, horizon - studyMonths) * monthlyGain);
  const totalStudyHours = roundTo(studyMonths * studyHoursPerWeek * WEEKS_PER_MONTH, 0);

  return {
    valid: true,
    errors: {},
    primaryOutcome: {
      label: `${horizon}-Month Assumed Net Skill ROI`,
      value: cumulativeNetGain,
      format: "signedCurrency",
      sublabel: `User-assumed ${expectedUpliftPct}% uplift (not guaranteed) after ${curToken(totalCashInvested)} cash cost + ${curToken(studyTimeOpportunityCost)} study-time opportunity cost`,
      sentiment: sentimentFromDelta(cumulativeNetGain),
    },
    secondaryMetrics: [
      {
        id: "total_investment",
        label: "Total Learning Investment",
        value: totalLearningInvestment,
        format: "currency",
        hint: "Tuition + equipment + foregone pay + study-hour opportunity value",
        sentiment: "neutral",
      },
      {
        id: "additional_income",
        label: `Assumed Extra Income (${horizon}m)`,
        value: totalAdditionalIncome,
        format: "currency",
        hint: "User-defined salary uplift assumption — not guaranteed",
        sentiment: totalAdditionalIncome > 0 ? "positive" : "neutral",
      },
      {
        id: "payback",
        label: "Cash Payback Period",
        value: paybackMonth ?? 0,
        format: "months",
        hint: paybackMonth ? "Month cumulative gain recovers cash investment" : "Does not break even within horizon",
        sentiment: paybackMonth && paybackMonth <= 12 ? "positive" : "warning",
      },
      {
        id: "roi_pct",
        label: "Return on Investment",
        value: roiPct,
        format: "percent",
        sentiment: roiPct > 0 ? "positive" : "negative",
      },
    ],
    comparisonOptions: {
      optionAName: `Self-Study Alternative (${curToken(alternativeLearningCost)})`,
      optionBName: `Paid Program (${curToken(courseFee)})`,
      optionAValue: roundCurrency(totalCashInvested - courseFee + alternativeLearningCost),
      optionBValue: totalCashInvested,
      delta: roundCurrency(courseFee - alternativeLearningCost),
      format: "currency",
      summary: `Paid program costs ${curToken(Math.abs(courseFee - alternativeLearningCost))} ${courseFee >= alternativeLearningCost ? "more" : "less"} upfront than your alternative learning path (${totalStudyHours} study hours).`,
    },
    timeline,
    chartConfig: {
      type: "line",
      title: `Break-Even Timeline: Paid Program vs. Low-Cost Alternative (${horizon} Months)`,
      description: `Compares cumulative net return of the paid program against a ${curToken(alternativeLearningCost)} self-study alternative assuming the same user-defined salary uplift.`,
      series: [
        { key: "cumulativeNetRoi", label: "Paid Program Net Gain", colorToken: "primary", format: "currency" },
        { key: "alternativeSelfStudyNetRoi", label: "Alternative Learning Net Gain", colorToken: "secondary", format: "currency" },
      ],
      barData: [
        { name: "Total Cash Invested", value: totalCashInvested },
        { name: "Study-Time Opp. Cost", value: studyTimeOpportunityCost },
        { name: "Assumed Extra Income", value: totalAdditionalIncome },
      ],
    },
    outcomes: {
      positive: [
        `If your assumed ${expectedUpliftPct}% uplift materializes, monthly pay moves from ${curToken(currentMonthlyNet)} to ${curToken(expectedPostSkillMonthly)}.`,
        paybackMonth !== null
          ? `Full direct + foregone cash cost pays back in month ${paybackMonth}.`
          : "Skill capabilities compound beyond the modeled 24-month window.",
      ],
      negative: [
        `Commits ${curToken(totalLearningInvestment)} in combined cash and ${totalStudyHours} study hours before uplift starts.`,
        "Salary increases are user-defined assumptions, not guaranteed outcomes — employers do not automatically raise pay for certificates.",
      ],
    },
    insights: {
      whatChanged: `Under your assumed ${expectedUpliftPct}% uplift, the investment yields ${scurToken(cumulativeNetGain)} cash gain (${roiPct.toFixed(1)}% ROI including study-time cost; real: ${scurToken(realNetGain)}).`,
      whyChanged: `After ${studyMonths} study month(s) (${studyHoursPerWeek} hrs/wk), each working month adds ${curToken(netPostStudyLift)} toward recovering ${curToken(totalCashInvested)}.`,
      biggestRisk:
        "Assuming a guaranteed raise after finishing a course — without a role move or measurable portfolio output, uplift can be delayed or zero.",
      mainTradeoff:
        "Higher structured tuition cost for guided accountability versus a leaner self-study alternative requiring stronger self-discipline.",
      sensitiveAssumptions: [
        `User-assumed salary uplift (${expectedUpliftPct}% — not guaranteed)`,
        `Study hours & opportunity rate (${studyHoursPerWeek} hrs/wk at ${curToken(studyHourOpportunityValue)}/hr)`,
        `Alternative learning cost (${curToken(alternativeLearningCost)})`,
      ],
    },
    formulaBreakdown: [
      { label: "Expected Post-Skill Pay (Assumed)", value: expectedPostSkillMonthly, format: "currency" },
      { label: "Total Study Hours", value: totalStudyHours, format: "number" },
      { label: "Real (Inflation-Adjusted) Gain", value: realNetGain, format: "signedCurrency" },
    ],
  };
}
