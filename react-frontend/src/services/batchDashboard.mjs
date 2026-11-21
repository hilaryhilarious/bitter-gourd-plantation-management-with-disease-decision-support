// Pure, read-only statistics for the plantation batch dashboard.
// Nothing here writes to the API; every figure is derived from fetched records.

const value = (record) => record?.attributes || record || {};
const day = (date) => (date ? String(date).slice(0, 10) : null);
const count = (n) => {
  const v = Number(n);
  return Number.isFinite(v) ? v : 0;
};

// Kilograms are summed as integer grams so 0.1 + 0.2 stays 0.3.
const grams = (kg) => Math.round(count(kg) * 1000);
const kgFromGrams = (g) => g / 1000;

export function batchId(batch) {
  return String(batch?.batch_id ?? batch?.id ?? "");
}

// Latest observation by recorded date, ties broken by highest record id.
export function latestPopulation(records = []) {
  let latest = null;
  for (const record of records) {
    const date = day(record.recorded_at);
    if (!date) continue;
    if (
      !latest ||
      date > day(latest.recorded_at) ||
      (date === day(latest.recorded_at) &&
        count(record.population_record_id) > count(latest.population_record_id))
    ) {
      latest = record;
    }
  }
  return latest;
}

// Replacement seedlings are reported on their own and never added to the
// living-plant count: only a new population observation changes that figure.
export function replacementTotal(records = []) {
  return records.reduce((sum, record) => sum + count(record.quantity), 0);
}

export function harvestBatchId(harvest) {
  const a = value(harvest);
  const id =
    a.batchId ?? harvest?.relationships?.plantingBatch?.data?.id ?? null;
  return id === null || id === undefined || id === "" ? null : String(id);
}

export function summarizeHarvests(harvests = []) {
  const byBatch = new Map();
  let totalGrams = 0;
  let unassignedGrams = 0;
  let unassignedCount = 0;

  for (const harvest of harvests) {
    const g = grams(value(harvest).quantityKg);
    totalGrams += g;
    const id = harvestBatchId(harvest);
    if (id === null) {
      unassignedGrams += g;
      unassignedCount += 1;
      continue;
    }
    const entry = byBatch.get(id) || { grams: 0, count: 0, latest: null };
    entry.grams += g;
    entry.count += 1;
    const date = day(value(harvest).harvestDate);
    if (date && (!entry.latest || date > entry.latest)) entry.latest = date;
    byBatch.set(id, entry);
  }

  return {
    totalKg: kgFromGrams(totalGrams),
    count: harvests.length,
    unassigned: { kg: kgFromGrams(unassignedGrams), count: unassignedCount },
    byBatch: new Map(
      [...byBatch].map(([id, e]) => [
        id,
        { kg: kgFromGrams(e.grams), count: e.count, latest: e.latest },
      ]),
    ),
  };
}

// data: { batches, populations: {batchId: records[]}, replacements: {batchId: records[]}, harvests }
export function buildDashboard({
  batches = [],
  populations = {},
  replacements = {},
  harvests = [],
} = {}) {
  const harvest = summarizeHarvests(harvests);

  const rows = batches.map((batch) => {
    const id = batchId(batch);
    const latest = latestPopulation(populations[id] || []);
    const batchHarvest = harvest.byBatch.get(id) || null;
    return {
      id,
      plotLabel: batch.plot_label || `Batch ${id}`,
      sownAt: day(batch.sown_at),
      plantedAt: day(batch.planted_at),
      seedsPlanted: count(batch.seeds_planted),
      initialTransplanted: count(batch.initial_transplanted_count),
      plantingPositions:
        batch.planting_positions === null ||
        batch.planting_positions === undefined
          ? null
          : count(batch.planting_positions),
      latestRecordedAt: latest ? day(latest.recorded_at) : null,
      latestLiving: latest ? count(latest.living_count) : null,
      latestCasualties: latest ? count(latest.casualty_count) : null,
      replacements: replacementTotal(replacements[id] || []),
      replacementRecords: (replacements[id] || []).length,
      harvestKg: batchHarvest ? batchHarvest.kg : 0,
      harvestCount: batchHarvest ? batchHarvest.count : 0,
      latestHarvest: batchHarvest ? batchHarvest.latest : null,
    };
  });

  const observed = rows.filter((row) => row.latestLiving !== null);

  return {
    rows,
    totals: {
      batches: rows.length,
      seedsPlanted: rows.reduce((n, r) => n + r.seedsPlanted, 0),
      initialTransplanted: rows.reduce((n, r) => n + r.initialTransplanted, 0),
      // null means no batch has a population observation yet ("Not recorded").
      latestLiving: observed.length
        ? observed.reduce((n, r) => n + r.latestLiving, 0)
        : null,
      batchesWithoutObservation: rows.length - observed.length,
      replacements: rows.reduce((n, r) => n + r.replacements, 0),
      harvestKg: harvest.totalKg,
      harvestCount: harvest.count,
    },
    unassignedHarvest: harvest.unassigned,
  };
}

export function formatKg(kg) {
  return `${Number(kg).toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 3,
  })} kg`;
}
