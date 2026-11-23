import { usePlantationSearchParams } from "../context/PlantationScope";
import { useLanguage } from "../context/LanguageContext";

import { useState } from "react";
import { Link } from "react-router-dom";
import { useApi } from "../hooks/useApi";
import { api, message, rows, recordId } from "../services/api";
import { Empty, ErrorBox, Loading, Notice, PageTitle, Pagination,} from "../components/UI";

export default function PlantingBatches()
{
    const { t } = useLanguage();
    const [,, plantationId] = usePlantationSearchParams();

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

    const state = useApi(
    plantationId
        ? `plantations/${plantationId}/batches?page=${page}`
        : null
    );

    const batches = rows(state.data);

    async function createBatch(event) {
        event.preventDefault();

        if ( positions !== "" && Number(initialCount || 0) > Number(positions))
            {
                setError( t("Initially transplanted seedlings cannot exceed planting positions.", "Hindi maaaring lumampas ang bilang ng mga unang inilipat-tanim na punla sa mga puwesto ng tanim.")
            ); return;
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

        setPage(1);
        setNotice(t("Planting batch created successfully.", "Nagawa na ang batch ng tanim."));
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
            <h2>{t("Create planting batch", "Gumawa ng batch ng tanim")}</h2>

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
        </section>

        <section className="panel gd-batch-form-panel">
            <h2>{t("Existing planting batches", "Mga naitalang batch ng tanim")}</h2>

            <ErrorBox retry={state.reload}>{state.error}</ErrorBox>

            {state.loading ? (
            <Loading />
            ) : batches.length ? (
            <div className="plantation-grid">
                {batches.map((batch) => (
                <article
                    className="plantation-card"
                    key={recordId(batch)}
                >
                    <div className="plantation-card-content">
                    <h3>{batch.plot_label}</h3>

                    <p>
                        {t("Sown", "Inihasik")}: {batch.sown_at?.slice(0, 10) || t("Not recorded", "Walang tala")}
                    </p>

                    <p>
                        Transplanted:{" "}
                        {batch.planted_at?.slice(0, 10) || t("Not recorded", "Walang tala")}
                    </p>

                    <p>
                        Initial plants:{" "}
                        {batch.initial_transplanted_count}
                    </p>

                    <p>
                        Planting positions:{" "}
                        {batch.planting_positions ?? t("Not specified", "Hindi tinukoy")}
                    </p>

                    <Link
                        className="text-button"
                        to={`/planting-batches/${recordId(batch)}?plantation=${plantationId}`}
                    >
                        {t("View batch records", "Tingnan ang mga tala ng batch")}
                    </Link>
                    </div>
                </article>
                ))}
            </div>
            ) : (
            !state.error && (
                <Empty title={t("No planting batches yet", "Wala pang batch ng tanim")}>
                {t("Create a planting batch to begin monitoring.", "Gumawa ng batch upang masimulan ang pagsubaybay.")}
                </Empty>
            )
            )}
        <Pagination meta={state.data?.meta} page={page} setPage={setPage}/>
        </section>
        </>
    );
}
