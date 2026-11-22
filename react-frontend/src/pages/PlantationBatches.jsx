
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useApi } from "../hooks/useApi";
import { api, message, rows, recordId } from "../services/api";
import { Empty, ErrorBox, Loading, Notice, PageTitle, Pagination,} from "../components/UI";

export default function PlantingBatches()
{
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
                setError( "Initially transplanted seedlings cannot exceed planting positions."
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
            <h2>Create planting batch</h2>

        <Pagination meta={state.data?.meta} page={page} setPage={setPage}/>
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
        </section>

        <section className="panel">
            <h2>Existing planting batches</h2>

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
                        Sown: {batch.sown_at?.slice(0, 10) || "Not recorded"}
                    </p>

                    <p>
                        Transplanted:{" "}
                        {batch.planted_at?.slice(0, 10) || "Not recorded"}
                    </p>

                    <p>
                        Initial plants:{" "}
                        {batch.initial_transplanted_count}
                    </p>

                    <p>
                        Planting positions:{" "}
                        {batch.planting_positions ?? "Not specified"}
                    </p>

                    <Link
                        className="text-button"
                        to={`/planting-batches/${recordId(batch)}?plantation=${plantationId}`}
                    >
                        View batch records
                    </Link>
                    </div>
                </article>
                ))}
            </div>
            ) : (
            !state.error && (
                <Empty title="No planting batches yet">
                Create a planting batch to begin monitoring.
                </Empty>
            )
            )}
        </section>
        </>
    );
}
