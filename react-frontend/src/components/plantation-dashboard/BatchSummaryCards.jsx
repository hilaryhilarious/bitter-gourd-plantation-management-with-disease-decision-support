import { formatKg } from "../../services/batchDashboard.mjs";

import { useLanguage } from "../../context/LanguageContext";

export default function BatchSummaryCards({ totals }) {
  const { t } = useLanguage();
  const living =
    totals.latestLiving === null
      ? t("Not recorded", "Wala pang tala")
      : totals.latestLiving.toLocaleString();

  const cards = [
    [t("Planting batches", "Mga batch ng tanim"), totals.batches.toLocaleString()],
    [t("Seeds planted", "Mga binhing itinanim"), totals.seedsPlanted.toLocaleString()],
    [t("Initially transplanted", "Mga unang inilipat-tanim"), totals.initialTransplanted.toLocaleString()],
    [
      t("Observed living plants", "Naitalang buhay na halaman"),
      living,
      totals.latestLiving !== null && totals.batchesWithoutObservation
        ? `Latest observed counts; ${totals.batchesWithoutObservation} batch(es) not yet observed`
        : t("Sum of each batch's latest observed count", "Kabuuan ng pinakahuling bilang sa bawat batch"),
    ],
    [
      t("Replacement seedlings", "Mga pamalit na punla"),
      totals.replacements.toLocaleString(),
      t("Recorded separately from living count", "Hiwalay sa bilang ng mga buhay na halaman"),
    ],
    [
      t("Total harvest", "Kabuuang ani"),
      formatKg(totals.harvestKg),
      `${totals.harvestCount} harvest record(s)`,
    ],
  ];

  return (
    <div className="stats-grid document-stats gd-batch-stats">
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
