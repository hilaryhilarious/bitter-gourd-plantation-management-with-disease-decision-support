import { formatKg } from "../../services/batchDashboard.mjs";

const NOT_RECORDED = "Not recorded";

export default function BatchSummaryCards({ totals }) {
  const living =
    totals.latestLiving === null
      ? NOT_RECORDED
      : totals.latestLiving.toLocaleString();

  const cards = [
    ["Planting batches", totals.batches.toLocaleString()],
    ["Seeds planted", totals.seedsPlanted.toLocaleString()],
    ["Initially transplanted", totals.initialTransplanted.toLocaleString()],
    [
      "Observed living plants",
      living,
      totals.latestLiving !== null && totals.batchesWithoutObservation
        ? `Latest observed counts; ${totals.batchesWithoutObservation} batch(es) not yet observed`
        : "Sum of each batch's latest observed count",
    ],
    [
      "Replacement seedlings",
      totals.replacements.toLocaleString(),
      "Recorded separately from living count",
    ],
    [
      "Total harvest",
      formatKg(totals.harvestKg),
      `${totals.harvestCount} harvest record(s)`,
    ],
  ];

  return (
    <div className="stats-grid document-stats">
      {cards.map(([title, value, hint]) => (
        <div className="stat-card" key={title}>
          <span>{title}</span>
          <strong>{value}</strong>
          {hint && <small>{hint}</small>}
        </div>
      ))}
    </div>
  );
}
