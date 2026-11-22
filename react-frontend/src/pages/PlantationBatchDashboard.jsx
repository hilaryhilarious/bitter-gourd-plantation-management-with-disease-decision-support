import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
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
  const [params, setParams] = useSearchParams();
  const plantationId = params.get("plantation") || "";
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState({ data: null, loading: false, error: "" });
  const [updatedAt, setUpdatedAt] = useState(null);

  useEffect(() => {
    if (!plantationId) {
      setState({ data: null, loading: false, error: "" });
      return undefined;
    }
    const controller = new AbortController();
    setState((previous) => ({ ...previous, loading: true, error: "" }));
    loadPlantation(plantationId, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setState({ data, loading: false, error: "" });
        setUpdatedAt(new Date());
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setState({ data: null, loading: false, error: message(error) });
      });
    return () => controller.abort();
  }, [plantationId, revision]);

  const dashboard = useMemo(
    () => (state.data ? buildDashboard(state.data) : null),
    [state.data],
  );

  const choosePlantation = (id) =>
    setParams(id ? { plantation: id } : {}, { replace: true });
  const refresh = () => setRevision((n) => n + 1);

  return (
    <>
      <PageTitle
        title="Plantation batch dashboard"
        description="Planting batches, seedling populations, replacements, and harvest production from recorded observations."
        action={
          plantationId && (
            <div className="row-actions">
              <Link
                className="button secondary"
                to={`/planting-batches?plantation=${plantationId}`}
              >
                Manage batches
              </Link>
              <button
                type="button"
                className="button"
                onClick={refresh}
                disabled={state.loading}
              >
                {state.loading ? "Refreshing…" : "Refresh"}
              </button>
            </div>
          )
        }
      />

      <section className="panel">
        <PlantationPicker
          value={plantationId}
          onChange={choosePlantation}
          disabled={state.loading}
        />
        {updatedAt && !state.loading && (
          <p className="muted">Last updated {updatedAt.toLocaleTimeString()}</p>
        )}
      </section>

      {!plantationId ? (
        <Empty title="Select a plantation">
          Choose a plantation above to view its planting-batch statistics.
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

              <section className="panel">
                <h2>Batch overview and plant population</h2>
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

              <section className="panel">
                <h2>Harvest production</h2>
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
