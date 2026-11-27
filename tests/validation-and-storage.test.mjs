import test from "node:test";
import assert from "node:assert/strict";
import { validateSimulatorInputs } from "@/lib/validation.js";
import {
  loadAppState,
  saveScenarioRecord,
  duplicateScenarioRecord,
  deleteScenarioRecord,
  exportScenariosPayload,
  importScenariosPayload,
  sanitizePlainValue,
} from "@/lib/storage.js";
import { getSimulatorById } from "@/data/simulators/index.js";

test("Validation rejects empty, NaN, out-of-range, and non-integer inputs", () => {
  const sim = getSimulatorById("job-vs-freelancing");
  const bad = {
    monthlyGrossSalary: "",
    employerBenefitsValue: -500,
    annualRaisePct: 150,
    salariedTaxPct: Number.NaN,
    hourlyRate: 1000,
    billableHoursPerWeek: 35,
    utilizationPct: 60,
    rampUpMonths: 1.5,
    monthlyBusinessExpenses: 2000,
    selfPaidBenefitsCost: 3000,
    freelanceTaxPct: 15,
    inflationPct: 6,
  };

  const result = validateSimulatorInputs(sim.inputs, bad);
  assert.equal(result.valid, false);
  assert.ok(result.errors.monthlyGrossSalary);
  assert.ok(result.errors.employerBenefitsValue);
  assert.ok(result.errors.annualRaisePct);
  assert.ok(result.errors.salariedTaxPct);
  assert.ok(result.errors.rampUpMonths);
});

test("Storage sanitization strips prototype-pollution keys", () => {
  const malicious = JSON.parse('{"name":"Test","__proto__":{"polluted":true},"constructor":{"bad":1}}');
  const clean = sanitizePlainValue(malicious);
  assert.equal(Object.prototype.hasOwnProperty.call(clean, "__proto__"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(clean, "constructor"), false);
  assert.equal(({}).polluted, undefined);
});

test("Storage works gracefully when window/localStorage is absent and round-trips when mocked", () => {
  // Without window (SSR / Node)
  const noStorage = loadAppState();
  assert.equal(noStorage.ok, false);
  assert.equal(noStorage.state.version, 1);

  // Mock localStorage in global.window
  const store = new Map();
  globalThis.window = {
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
    },
  };

  try {
    const saved = saveScenarioRecord({
      simulatorId: "save-vs-spend",
      category: "money",
      slug: "save-vs-spend",
      name: "Laptop Decision <script>",
      horizonMonths: 12,
      currency: "INR",
      inputs: { purchasePrice: 120000 },
    });

    assert.equal(saved.ok, true);
    assert.equal(saved.scenarios.length, 1);
    assert.equal(saved.record.name.includes("<"), false);

    const dup = duplicateScenarioRecord(saved.record.id);
    assert.equal(dup.ok, true);
    assert.equal(dup.scenarios.length, 2);

    const exported = exportScenariosPayload();
    const del = deleteScenarioRecord(saved.record.id);
    assert.equal(del.scenarios.length, 1);

    const imp = importScenariosPayload(exported);
    assert.equal(imp.ok, true);
    assert.equal(imp.importedCount, 2);
    assert.equal(imp.scenarios.length, 3);

    const badImp = importScenariosPayload("{not-valid-json");
    assert.equal(badImp.ok, false);
  } finally {
    delete globalThis.window;
  }
});
