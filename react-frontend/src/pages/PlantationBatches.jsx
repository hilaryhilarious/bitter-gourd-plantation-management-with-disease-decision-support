
import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useApi } from "../hooks/useApi";
import {
  api,
  message,
  rows,
  recordId,
} from "../services/api";
import {
  Empty,
  ErrorBox,
  Loading,
  Notice,
  PageTitle,
  Pagination,
} from "../components/UI";

function getBatchPhase(batch, latestRecord) {
  if (latestRecord) return "monitoring";
  if (batch.planted_at) return "transplanted";
  if (batch.sown_at) return "sown";
  return "not-started";
}

const phaseLabels = {
  "not-started": "Not started",
  sown: "Sown",
  transplanted: "Transplanted",
  monitoring: "Monitoring",
};

export default function PlantingBatches() {
  const [params] = useSearchParams();
  const plantationId = params.get("plantation");

  const [plotLabel, setPlotLabel] = useState("");
  const [sownAt, setSownAt] = useState("");
  const [plantedAt, setPlantedAt] = useState("");
  const [seedsPlanted, setSeedsPlanted] = useState("");
  const [initialCount, setInitialCount] = useState("");
  const [positions, setPositions] = useState("");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [page, setPage] = useState(1);

  const [search, setSearch] = useState("");
  const [phaseFilter, setPhaseFilter] = useState("all");
  const [populationData, setPopulationData] = useState({});
  const [populationLoading, setPopulationLoading] = useState(false);

  const state = useApi(
    plantationId
      ? `plantations/${plantationId}/batches?page=${page}`
      : null
  );

  const batches = useMemo(
    () => rows(state.data),
    [state.data]
  );

  const batchKey = batches.map(recordId).join(",");

  useEffect(() => {
    if (!plantationId || !batches.length) {
      setPopulationData({});
      return;
    }

    const controller = new AbortController();

    async function loadPopulationRecords() {
      setPopulationLoading(true);

      const results = await Promise.all(
        batches.map(async (batch) => {
          const id = recordId(batch);

          try {
            const response = await api.get(
              `plantations/${plantationId}/batches/${id}/population-records?page=1`,
              { signal: controller.signal }
            );

            const records = rows(response.data);

            return [
              id,
              records.length ? records[0] : null,
            ];
          } catch (err) {
            if (!controller.signal.aborted) {
              return [id, null];
            }
            return [id, null];
          }
        })
      );

      if (!controller.signal.aborted) {
        setPopulationData(Object.fromEntries(results));
        setPopulationLoading(false);
      }
    }

    loadPopulationRecords();

    return () => controller.abort();
  }, [plantationId, batchKey]);

  const monitoredBatches = useMemo(() => {
    return batches.map((batch) => {
      const id = recordId(batch);
      const latest = populationData[id] || null;

      return {
        ...batch,
        latestPopulation: latest,
        phase: getBatchPhase(batch, latest),
      };
    });
  }, [batches, populationData]);

  const filteredBatches = useMemo(() => {
    const query = search.trim().toLowerCase();

    return monitoredBatches.filter((batch) => {
      const matchesSearch =
        !query ||
        String(batch.plot_label || "")
          .toLowerCase()
          .includes(query) ||
        String(recordId(batch)).includes(query);

      const matchesPhase =
        phaseFilter === "all" ||
        batch.phase === phaseFilter;

      return matchesSearch && matchesPhase;
    });
  }, [monitoredBatches, search, phaseFilter]);

  const summary = useMemo(() => ({
    total: batches.length,
    sown: monitoredBatches.filter(
      (batch) => batch.phase === "sown"
    ).length,
    transplanted: monitoredBatches.filter(
      (batch) => batch.phase === "transplanted"
    ).length,
    monitoring: monitoredBatches.filter(
      (batch) => batch.phase === "monitoring"
    ).length,
  }), [batches, monitoredBatches]);

  async function createBatch(event) {
    event.preventDefault();

    if (
      positions !== "" &&
      Number(initialCount || 0) > Number(positions)
    ) {
      setError(
        "Initially transplanted seedlings cannot exceed planting positions."
      );
      return;
    }

    if (!plantationId) return;

    setBusy(true);
    setError("");
    setNotice("");

    try {
      await api.post(
        `plantations/${plantationId}/batches`,
        {
          plot_label: plotLabel.trim(),
          sown_at: sownAt || null,
          planted_at: plantedAt || null,
          seeds_planted: Number(seedsPlanted || 0),
          initial_transplanted_count: Number(initialCount || 0),
          planting_positions: positions
            ? Number(positions)
            : null,
        }
      );

      setPlotLabel("");
      setSownAt("");
      setPlantedAt("");
      setSeedsPlanted("");
      setInitialCount("");
      setPositions("");

      setNotice("Planting batch created successfully.");
      state.reload();
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }

  if (!plantationId) {
    return (
      <Empty title="Select a plantation">
        Open a plantation to manage its planting batches.
      </Empty>
    );
  }

  return (
    <>
      <PageTitle
        title="Planting batches"
        description="Manage planting cycles, seedlings, and plant populations."
      />

      <Link
        className="back-link"
        to={`/plantations/${plantationId}`}
      >
        Back to plantation
      </Link>

      <Notice>{notice}</Notice>
      <ErrorBox>{error}</ErrorBox>

      <section className="panel">
        <h2 style={{ padding: "20px 23px 0" }}>
          Batch overview
        </h2>

        <div
          className="plantation-grid"
          style={{ padding: 20 }}
        >
          <article className="plantation-card">
            <div className="plantation-card-content">
              <p>Total batches</p>
              <h2>{summary.total}</h2>
            </div>
          </article>

          <article className="plantation-card">
            <div className="plantation-card-content">
              <p>Sown</p>
              <h2>{summary.sown}</h2>
            </div>
          </article>

          <article className="plantation-card">
            <div className="plantation-card-content">
              <p>Monitoring</p>
              <h2>{summary.monitoring}</h2>
            </div>
          </article>
        </div>
      </section>

      <section className="panel">
        <h2 style={{ padding: "20px 23px 0" }}>
          Create planting batch
        </h2>

        <div style={{ padding: "0 23px 23px" }}>
          <form onSubmit={createBatch}>
            <div className="form-grid">
              <label>
                Plot or batch label
                <input
                  required
                  maxLength={100}
                  value={plotLabel}
                  onChange={(e) => setPlotLabel(e.target.value)}
                  placeholder="Example: Plot A"
                />
              </label>

              <label>
                Sowing date
                <input
                  type="date"
                  value={sownAt}
                  onChange={(e) => setSownAt(e.target.value)}
                />
              </label>

              <label>
                Transplant date
                <input
                  type="date"
                  min={sownAt || undefined}
                  value={plantedAt}
                  onChange={(e) => setPlantedAt(e.target.value)}
                />
              </label>

              <label>
                Seeds planted
                <input
                  type="number"
                  min="0"
                  value={seedsPlanted}
                  onChange={(e) => setSeedsPlanted(e.target.value)}
                />
              </label>

              <label>
                Initially transplanted
                <input
                  type="number"
                  min="0"
                  value={initialCount}
                  onChange={(e) => setInitialCount(e.target.value)}
                />
              </label>

              <label>
                Planting positions
                <input
                  type="number"
                  min="0"
                  value={positions}
                  onChange={(e) => setPositions(e.target.value)}
                />
              </label>
            </div>

            <div className="form-actions">
              <button className="button" disabled={busy}>
                {busy ? "Saving..." : "Create batch"}
              </button>
            </div>
          </form>
        </div>
      </section>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Existing planting batches</h2>
            <p>
              Search and monitor your planting batches.
            </p>
          </div>
        </div>

        <div style={{ padding: "0 23px 20px" }}>
          <div className="form-grid">
            <label>
              Search batch
              <input
                type="search"
                value={search}
                placeholder="Search plot label or batch ID..."
                onChange={(e) => setSearch(e.target.value)}
              />
            </label>

            <label>
              Filter by phase
              <select
                value={phaseFilter}
                onChange={(e) => setPhaseFilter(e.target.value)}
              >
                <option value="all">All phases</option>
                <option value="not-started">Not started</option>
                <option value="sown">Sown</option>
                <option value="transplanted">Transplanted</option>
                <option value="monitoring">Monitoring</option>
              </select>
            </label>
          </div>
        </div>

        <ErrorBox retry={state.reload}>
          {state.error}
        </ErrorBox>

        {state.loading ? (
          <Loading />
        ) : filteredBatches.length ? (
          <div className="plantation-grid" style={{ padding: 20 }}>
            {filteredBatches.map((batch) => {
              const id = recordId(batch);
              const latest = batch.latestPopulation;

              return (
                <article className="plantation-card" key={id}>
                  <div className="plantation-card-art">
                    <span className="plot-label">
                      PLANTING BATCH
                    </span>
                    <span className={`badge ${batch.phase}`}>
                      {phaseLabels[batch.phase]}
                    </span>
                  </div>

                  <div className="plantation-card-content">
                    <h2>{batch.plot_label}</h2>

                    <p>
                      <strong>Batch ID:</strong> {id}
                    </p>

                    <p>
                      <strong>Sown:</strong>{" "}
                      {batch.sown_at?.slice(0, 10) || "Not recorded"}
                    </p>

                    <p>
                      <strong>Transplanted:</strong>{" "}
                      {batch.planted_at?.slice(0, 10) || "Not recorded"}
                    </p>

                    <div className="plot-facts">
                      <span>
                        <strong>
                          {batch.initial_transplanted_count ?? 0}
                        </strong>
                        Initial plants
                      </span>

                      <span>
                        <strong>
                          {batch.planting_positions ?? "—"}
                        </strong>
                        Planting positions
                      </span>

                      <span>
                        <strong>
                          {latest?.living_count ?? "—"}
                        </strong>
                        Living plants
                      </span>
                    </div>

                    <p>
                      <strong>Latest casualties:</strong>{" "}
                      {latest?.casualty_count ?? "No record"}
                    </p>

                    <p className="cell-subtext">
                      {latest
                        ? `Last observation: ${String(latest.recorded_at).slice(0, 10)}`
                        : populationLoading
                          ? "Loading population records..."
                          : "No population observation recorded."}
                    </p>

                    <Link
                      className="text-button"
                      to={`/planting-batches/${id}?plantation=${plantationId}`}
                    >
                      View batch records
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          !state.error && (
            <Empty title="No matching planting batches">
              Try another search or filter, or create a new planting batch.
            </Empty>
          )
        )}

        <Pagination
          meta={state.data?.meta}
          page={page}
          setPage={setPage}
        />
      </section>
    </>
  );
}
