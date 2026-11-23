import { usePlantationSearchParams } from "../context/PlantationScope";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";
import { allPages, message } from "../services/api";
import { batchId, buildDashboard } from "../services/batchDashboard.mjs";
import {
  Empty,
  ErrorBox,
  Loading,
  PageTitle,
  PlantationPicker,
} from "../components/UI";
import BatchSummaryCards from "../components/plantation-dashboard/BatchSummaryCards";
import BatchPopulationTable from "../components/plantation-dashboard/BatchPopulationTable";
import BatchHarvestSummary from "../components/plantation-dashboard/BatchHarvestSummary";

// Read-only: this page only issues GET requests to existing endpoints.
async function loadPlantation(plantationId, signal) {
  const base = `plantations/${plantationId}`;
  const [batches, harvests] = await Promise.all([
    allPages(`${base}/batches`, { signal }),
    allPages(`${base}/harvests`, { signal }),
  ]);

  const populations = {};
  const replacements = {};
  await Promise.all(
    batches.map(async (batch) => {
      const id = batchId(batch);
      const [population, replacement] = await Promise.all([
        allPages(`${base}/batches/${id}/population-records`, { signal }),
        allPages(`${base}/batches/${id}/replacement-records`, { signal }),
      ]);
      populations[id] = population;
      replacements[id] = replacement;
    }),
  );

  return { batches, harvests, populations, replacements };
}

export default function PlantationBatchDashboard() {
  const { language, t } = useLanguage();
  const [, setParams, plantationId] = usePlantationSearchParams();
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState({ data: null, loading: false, error: "" });
  

  useEffect(() => {
    if (!plantationId) {
      setState({ data: null, loading: false, error: "" });
      return undefined;
    }
    const controller = new AbortController();
    setState((previous) => previous.plantationId === plantationId
      ? { ...previous, loading: true, error: "" }
      : { data: null, loading: true, error: "", plantationId });
    loadPlantation(plantationId, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setState({ data, loading: false, error: "", plantationId, updatedAt: new Date() });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setState({ data: null, loading: false, error: message(error) });
      });
    return () => controller.abort();
  }, [plantationId, revision]);

  const dashboard = useMemo(
    () => (state.plantationId === plantationId && state.data ? buildDashboard(state.data) : null),
    [state.data, state.plantationId, plantationId],
  );

  const choosePlantation = (id) =>
    setParams({ plantation: id }, { replace: true });
  const refresh = () => setRevision((n) => n + 1);

  return (
    <>
      <PageTitle
        title={t("Plantation batch dashboard", "Dashboard ng mga batch ng taniman")}
        description={t("Track planting, plant counts, replacements, and harvests.", "Subaybayan ang pagtatanim, bilang ng halaman, mga pamalit, at ani.")}
        action={
          plantationId && (
            <div className="row-actions">
              <Link
                className="button secondary"
                to={`/planting-batches?plantation=${plantationId}`}
              >
                {t("Manage batches", "Pamahalaan ang mga batch")}
              </Link>
              <button
                type="button"
                className="button"
                onClick={refresh}
                    >
                {state.loading ? t("Refreshing…", "Ina-update…") : t("Refresh", "I-update")}
              </button>
            </div>
          )
        }
      />

      <section className="panel gd-batch-panel">
        <PlantationPicker
          language={language}
          value={plantationId}
          onChange={choosePlantation}
        />
        {state.plantationId === plantationId && state.updatedAt && !state.loading && (
          <p className="muted">{t("Last updated", "Huling update")} {state.updatedAt.toLocaleTimeString(language === "fil" ? "fil-PH" : undefined)}</p>
        )}
      </section>

      {!plantationId ? (
        <Empty title={t("Select a plantation", "Pumili ng taniman")}>
          {t("Choose a plantation to see its planting and harvest records.", "Pumili ng taniman upang makita ang mga tala ng pagtatanim at ani.")}
        </Empty>
      ) : (
        <>
          <ErrorBox retry={refresh}>{state.error}</ErrorBox>

          {state.loading && !dashboard && (
            <Loading label="Loading plantation batch records…" />
          )}

          {dashboard && (
            <>
              <BatchSummaryCards totals={dashboard.totals} />

              <section className="panel gd-batch-panel">
                <h2>{t('Batch overview and plant population', 'Buod ng mga batch at bilang ng halaman')}</h2>
                <p className="muted">
                  Living plants and casualties come from each batch's latest
                  population observation. Replacement seedlings are shown
                  separately and are not added to the living count.
                </p>
                <BatchPopulationTable
                  rows={dashboard.rows}
                  plantationId={plantationId}
                />
              </section>

              <section className="panel gd-batch-panel">
                <h2>{t('Harvest production', 'Kabuuang ani')}</h2>
                <BatchHarvestSummary
                  rows={dashboard.rows}
                  totals={dashboard.totals}
                  unassigned={dashboard.unassignedHarvest}
                />
              </section>
            </>
          )}
        </>
      )}
    </>
  );
}
