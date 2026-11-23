import { usePlantationSearchParams } from "../context/PlantationScope";
import { useLanguage } from "../context/LanguageContext";

import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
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

export default function PlantingBatches() {
  const [, , plantationId] = usePlantationSearchParams();
  return <PlantingBatchesContent key={plantationId} plantationId={plantationId} />;
}

function PlantingBatchesContent({ plantationId }) {
  const { t } = useLanguage();
  const phaseLabels = {
    "not-started": t("Not started", "Hindi pa nasisimulan"),
    sown: t("Sown", "Inihasik"),
    transplanted: t("Transplanted", "Inilipat-tanim"),
    monitoring: t("Monitoring", "Sinusubaybayan"),
  };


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

  useEffect(() => {
    if (!plantationId || !batches.length) {
      setPopulationData({});
      setPopulationLoading(false);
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
          } catch {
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
  }, [plantationId, batches]);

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
    if (busy) return;
    setError("");
    setNotice("");

    if (
      positions !== "" &&
      Number(initialCount || 0) > Number(positions)
    ) {
      setError(
        t("Initially transplanted seedlings cannot exceed planting positions.", "Hindi maaaring lumampas ang bilang ng mga unang inilipat-tanim na punla sa mga puwesto ng tanim.")
      );
      return;
    }

    if (!plantationId) return;

    setBusy(true);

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

      setNotice(t("Planting batch created successfully.", "Nagawa na ang batch ng tanim."));
      setPage(1);
      state.reload();
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }

  if (!plantationId) {
    return (
      <Empty title={t("Select a plantation", "Pumili ng taniman")}>
        {t("Open a plantation to manage its planting batches.", "Buksan ang isang taniman upang pamahalaan ang mga batch nito.")}
      </Empty>
    );
  }

  return (
    <>
      <PageTitle
        title={t("Planting batches", "Mga batch ng tanim")}
        description={t("Manage planting cycles, seedlings, and plant populations.", "Pamahalaan ang mga siklo ng pagtatanim, mga punla, at bilang ng halaman.")}
      />

      <Link
        className="back-link"
        to={`/plantations/${plantationId}`}
      >
        {t("Back to plantation", "Bumalik sa taniman")}
      </Link>

      <Notice>{notice}</Notice>
      <ErrorBox>{error}</ErrorBox>

      <section className="panel gd-batch-form-panel">
        <h2>
          {t("Batch overview", "Buod ng mga batch")}
        </h2>

        <div
          className="plantation-grid"
         
        >
          <article className="plantation-card">
            <div className="plantation-card-content">
              <p>{t("Batches on this page", "Kabuuang batch sa pahinang ito")}</p>
              <h2>{summary.total}</h2>
            </div>
          </article>

          <article className="plantation-card">
            <div className="plantation-card-content">
              <p>{t("Sown", "Inihasik")}</p>
              <h2>{summary.sown}</h2>
            </div>
          </article>

          <article className="plantation-card">
            <div className="plantation-card-content">
              <p>{t("Monitoring", "Sinusubaybayan")}</p>
              <h2>{summary.monitoring}</h2>
            </div>
          </article>
        </div>
      </section>

      <section className="panel gd-batch-form-panel">
        <h2>
          {t("Create planting batch", "Gumawa ng batch ng tanim")}
        </h2>

        <div>
          <form onSubmit={createBatch}>
            <div className="form-grid">
              <label>
                {t("Plot or batch label", "Pangalan ng lote o batch")}
                <input
                  required
                  maxLength={100}
                  value={plotLabel}
                  onChange={(e) => setPlotLabel(e.target.value)}
                  placeholder={t("Example: Plot A", "Halimbawa: Lote A")}
                />
              </label>

              <label>
                {t("Sowing date", "Petsa ng paghahasik")}
                <input
                  type="date"
                  value={sownAt}
                  onChange={(e) => setSownAt(e.target.value)}
                />
              </label>

              <label>
                {t("Transplant date", "Petsa ng paglilipat-tanim")}
                <input
                  type="date"
                  min={sownAt || undefined}
                  value={plantedAt}
                  onChange={(e) => setPlantedAt(e.target.value)}
                />
              </label>

              <label>
                {t("Seeds planted", "Mga binhing itinanim")}
                <input
                  type="number"
                  min="0"
                  value={seedsPlanted}
                  onChange={(e) => setSeedsPlanted(e.target.value)}
                />
              </label>

              <label>
                {t("Initially transplanted", "Bilang ng unang inilipat-tanim")}
                <input
                  type="number"
                  min="0"
                  value={initialCount}
                  onChange={(e) => setInitialCount(e.target.value)}
                />
              </label>

              <label>
                {t("Planting positions", "Mga puwesto ng tanim")}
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
                {busy ? t("Saving...", "Sine-save…") : t("Create batch", "Gumawa ng batch")}
              </button>
            </div>
          </form>
        </div>
      </section>

      <section className="panel gd-batch-form-panel">
        <div className="panel-heading">
          <div>
            <h2>{t("Existing planting batches", "Mga naitalang batch ng tanim")}</h2>
            <p>
              {t("Search and monitor batches on this page.", "Hanapin at subaybayan ang mga batch sa pahinang ito.")}
            </p>
          </div>
        </div>

        <div>
          <div className="form-grid">
            <label>
              {t("Search batch", "Maghanap ng batch")}
              <input
                type="search"
                value={search}
                placeholder={t("Search plot label or batch ID...", "Hanapin ang pangalan ng lote o ID ng batch…")}
                onChange={(e) => setSearch(e.target.value)}
              />
            </label>

            <label>
              {t("Filter by phase", "Salain ayon sa yugto")}
              <select
                value={phaseFilter}
                onChange={(e) => setPhaseFilter(e.target.value)}
              >
                <option value="all">{t("All phases", "Lahat ng yugto")}</option>
                <option value="not-started">{t("Not started", "Hindi pa nasisimulan")}</option>
                <option value="sown">{t("Sown", "Inihasik")}</option>
                <option value="transplanted">{t("Transplanted", "Inilipat-tanim")}</option>
                <option value="monitoring">{t("Monitoring", "Sinusubaybayan")}</option>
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
          <div className="plantation-grid">
            {filteredBatches.map((batch) => {
              const id = recordId(batch);
              const latest = batch.latestPopulation;

              return (
                <article className="plantation-card" key={id}>
                  <div className="plantation-card-art">
                    <span className="plot-label">
                      {t("PLANTING BATCH", "BATCH NG TANIM")}
                    </span>
                    <span className={`badge ${batch.phase}`}>
                      {phaseLabels[batch.phase]}
                    </span>
                  </div>

                  <div className="plantation-card-content">
                    <h2>{batch.plot_label}</h2>

                    <p>
                      <strong>{t("Batch ID:", "ID ng batch:")}</strong> {id}
                    </p>

                    <p>
                      <strong>{t("Sown:", "Inihasik:")}</strong>{" "}
                      {batch.sown_at?.slice(0, 10) || t("Not recorded", "Walang tala")}
                    </p>

                    <p>
                      <strong>{t("Transplanted:", "Inilipat-tanim:")}</strong>{" "}
                      {batch.planted_at?.slice(0, 10) || t("Not recorded", "Walang tala")}
                    </p>

                    <div className="plot-facts">
                      <span>
                        <strong>
                          {batch.initial_transplanted_count ?? 0}
                        </strong>
                        {t("Initial plants", "Unang bilang ng halaman")}
                      </span>

                      <span>
                        <strong>
                          {batch.planting_positions ?? "—"}
                        </strong>
                        {t("Planting positions", "Mga puwesto ng tanim")}
                      </span>

                      <span>
                        <strong>
                          {latest?.living_count ?? "—"}
                        </strong>
                        {t("Living plants", "Mga buhay na halaman")}
                      </span>
                    </div>

                    <p>
                      <strong>{t("Latest casualties:", "Pinakahuling bilang ng namatay na halaman:")}</strong>{" "}
                      {latest?.casualty_count ?? t("No record", "Walang tala")}
                    </p>

                    <p className="cell-subtext">
                      {latest
                        ? `${t("Last observation", "Huling obserbasyon")}: ${String(latest.recorded_at).slice(0, 10)}`
                        : populationLoading
                          ? t("Loading population records...", "Kinukuha ang bilang ng mga halaman…")
                          : t("No population observation recorded.", "Wala pang obserbasyon sa bilang ng mga halaman.")}
                    </p>

                    <Link
                      className="text-button"
                      to={`/planting-batches/${id}?plantation=${plantationId}`}
                    >
                      {t("View batch records", "Tingnan ang mga tala ng batch")}
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          !state.error && (
            <Empty title={t("No matching planting batches", "Walang katugmang batch ng tanim")}>
              {t("Try another search or filter, or create a new planting batch.", "Subukan ang ibang paghahanap o filter, o gumawa ng bagong batch.")}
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



