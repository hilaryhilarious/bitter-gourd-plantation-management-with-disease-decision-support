import test from "node:test";
import assert from "node:assert/strict";
import {
  buildDashboard,
  latestPopulation,
  summarizeHarvests,
} from "../src/services/batchDashboard.mjs";

const harvest = (batchId, harvestDate, quantityKg) => ({
  id: `${batchId}-${harvestDate}`,
  attributes: { batchId, harvestDate, quantityKg },
});

test("latest population uses the most recent observation date", () => {
  const latest = latestPopulation([
    { population_record_id: 1, recorded_at: "2026-11-01", living_count: 90 },
    { population_record_id: 3, recorded_at: "2026-11-10T00:00:00.000000Z", living_count: 84 },
    { population_record_id: 2, recorded_at: "2026-11-05", living_count: 88 },
  ]);
  assert.equal(latest.living_count, 84);
  assert.equal(latestPopulation([]), null);
});

test("replacements never raise the living-plant count", () => {
  const d = buildDashboard({
    batches: [{ batch_id: 1, plot_label: "Plot A", initial_transplanted_count: 100 }],
    populations: { 1: [{ recorded_at: "2026-11-05", living_count: 92, casualty_count: 8 }] },
    replacements: { 1: [{ quantity: 5 }, { quantity: 3 }] },
  });
  assert.equal(d.rows[0].latestLiving, 92);
  assert.equal(d.rows[0].replacements, 8);
  assert.equal(d.totals.latestLiving, 92);
});

test("batches without observations report Not recorded instead of zero", () => {
  const d = buildDashboard({ batches: [{ batch_id: 1 }, { batch_id: 2 }] });
  assert.equal(d.rows[0].latestLiving, null);
  assert.equal(d.totals.latestLiving, null);
  assert.equal(d.totals.batchesWithoutObservation, 2);
});

test("harvest totals match the guide example and keep unassigned records apart", () => {
  const s = summarizeHarvests([
    harvest(1, "2026-08-10", "25.000"),
    harvest(1, "2026-08-13", "30.000"),
    harvest(1, "2026-08-16", "35.000"),
    harvest(null, "2026-07-01", "0.100"),
    harvest(null, "2026-07-02", "0.200"),
  ]);
  assert.equal(s.byBatch.get("1").kg, 90);
  assert.equal(s.byBatch.get("1").count, 3);
  assert.equal(s.byBatch.get("1").latest, "2026-08-16");
  assert.equal(s.unassigned.kg, 0.3);
  assert.equal(s.unassigned.count, 2);
  assert.equal(s.totalKg, 90.3);
});
