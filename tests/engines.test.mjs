import test from "node:test";
import assert from "node:assert/strict";
import { ALL_SIMULATORS } from "@/data/simulators/index.js";
import { getDefaultInputs, validateSimulatorInputs } from "@/lib/validation.js";
import { calculateDebtRepayment } from "@/engines/money/debt-repayment-strategy.js";
import { calculateEarlyLoanRepayment } from "@/engines/money/early-loan-repayment.js";

test("Registry contains exactly 18 simulators across 3 categories (6 each)", () => {
  assert.equal(ALL_SIMULATORS.length, 18);
  const byCategory = { career: 0, money: 0, business: 0 };
  for (const sim of ALL_SIMULATORS) {
    byCategory[sim.category] += 1;
  }
  assert.deepEqual(byCategory, { career: 6, money: 6, business: 6 });
});

for (const sim of ALL_SIMULATORS) {
  test(`${sim.id}: default inputs validate and produce deterministic structured output`, () => {
    const defaults = getDefaultInputs(sim.inputs);
    const validation = validateSimulatorInputs(sim.inputs, defaults);
    assert.equal(validation.valid, true, `Validation failed for ${sim.id}: ${JSON.stringify(validation.errors)}`);

    const resA = sim.calculate(validation.normalized, { horizonMonths: sim.defaultHorizon });
    const resB = sim.calculate(validation.normalized, { horizonMonths: sim.defaultHorizon });

    assert.equal(resA.valid, true);
    assert.deepEqual(resA, resB, `${sim.id} must be deterministic`);
    assert.ok(resA.primaryOutcome && Number.isFinite(resA.primaryOutcome.value));
    assert.ok(Array.isArray(resA.secondaryMetrics) && resA.secondaryMetrics.length >= 2);
    assert.ok(Array.isArray(resA.timeline) && resA.timeline.length >= sim.defaultHorizon);
    assert.ok(resA.insights && typeof resA.insights.biggestRisk === "string");
    assert.ok(resA.insights.mainTradeoff.length > 0);
  });

  test(`${sim.id}: handles minimum, maximum, and zero-tolerant boundaries without NaN/Infinity`, () => {
    const minInputs = {};
    const maxInputs = {};
    for (const field of sim.inputs) {
      if (field.type === "select") {
        minInputs[field.key] = field.options[0].value;
        maxInputs[field.key] = field.options[field.options.length - 1].value;
      } else {
        minInputs[field.key] = field.min;
        maxInputs[field.key] = field.max;
      }
    }

    const minVal = validateSimulatorInputs(sim.inputs, minInputs);
    const maxVal = validateSimulatorInputs(sim.inputs, maxInputs);
    assert.equal(minVal.valid, true);
    assert.equal(maxVal.valid, true);

    for (const horizon of sim.supportedHorizons) {
      const minRes = sim.calculate(minVal.normalized, { horizonMonths: horizon });
      const maxRes = sim.calculate(maxVal.normalized, { horizonMonths: horizon });

      assert.ok(Number.isFinite(minRes.primaryOutcome.value), `${sim.id} min NaN at ${horizon}m`);
      assert.ok(Number.isFinite(maxRes.primaryOutcome.value), `${sim.id} max NaN at ${horizon}m`);
      assert.ok(minRes.timeline.length >= horizon);
      assert.ok(maxRes.timeline.length >= horizon);
    }
  });

  test(`${sim.id}: all 3 scenario presets calculate cleanly`, () => {
    const defaults = getDefaultInputs(sim.inputs);
    for (const presetKey of ["conservative", "moderate", "optimistic"]) {
      const preset = sim.presets[presetKey];
      assert.ok(preset, `${sim.id} missing preset ${presetKey}`);
      const merged = { ...defaults, ...preset.overrides };
      const val = validateSimulatorInputs(sim.inputs, merged);
      assert.equal(val.valid, true, `${sim.id} preset ${presetKey} invalid`);
      const out = sim.calculate(val.normalized, { horizonMonths: 12 });
      assert.ok(Number.isFinite(out.primaryOutcome.value));
    }
  });
}

test("Debt Repayment: Avalanche saves >= Snowball interest when higher APR has larger balance", () => {
  const out = calculateDebtRepayment(
    {
      debt1Balance: 100000,
      debt1AprPct: 36,
      debt1MinPayment: 4000,
      debt2Balance: 40000,
      debt2AprPct: 12,
      debt2MinPayment: 2000,
      debt3Balance: 0,
      debt3AprPct: 0,
      debt3MinPayment: 0,
      extraMonthlyPayment: 5000,
      preferredStrategy: "avalanche",
    },
    { horizonMonths: 24 }
  );
  assert.ok(out.comparisonOptions.delta > 0);
});

test("Early Loan Repayment: 0% APR handles division without NaN", () => {
  const out = calculateEarlyLoanRepayment(
    {
      loanPrincipal: 120000,
      loanAprPct: 0,
      remainingTenureMonths: 12,
      extraMonthlyPrepayment: 2000,
      prepaymentPenaltyPct: 0,
      alternativeInvestmentReturnPct: 8,
    },
    { horizonMonths: 12 }
  );
  assert.equal(out.valid, true);
  assert.ok(Number.isFinite(out.primaryOutcome.value));
});
