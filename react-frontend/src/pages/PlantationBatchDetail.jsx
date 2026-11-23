import { usePlantationSearchParams } from "../context/PlantationScope";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useApi } from "../hooks/useApi";
import { api, attrs, message, rows, recordId } from "../services/api";
import { Empty, ErrorBox, Loading, Notice, PageTitle, Pagination,} from "../components/UI";

function RecordsSection({ title, endpoint, fields, display, minDate }) {
    const [page, setPage] = useState(1);
    const [values, setValues] = useState({});
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const state = useApi(`${endpoint}?page=${page}`);

    async function save(event) {
        event.preventDefault();
        setBusy(true);
        setError("");
        setNotice("");

        const payload = {};
        for (const field of fields) {
        const value = values[field.key] ?? "";
        payload[field.key] =
            field.type === "number"
            ? value === "" && field.optional
                ? null
                : Number(value)
            : value === "" && field.optional
                ? null
                : value;
        }

        try {
        await api.post(endpoint, payload);
        setValues({});
        setPage(1);
        state.reload();
        setNotice("Record saved successfully.");
        } catch (err) {
        setError(message(err));
        } finally {
        setBusy(false);
        }
    }

    return (
        <section className="panel">
        <h2>{title}</h2>
        <Notice>{notice}</Notice>
        <ErrorBox>{error}</ErrorBox>

        <form onSubmit={save}>
            <div className="form-grid">
            {fields.map((field) => (
                <label key={field.key}>
                {field.label}
                <input
                    type={field.type}
                    required={!field.optional}
                    min={
                    field.type === "date"
                        ? minDate || undefined
                        : field.type === "number"
                        ? field.min ?? 0
                        : undefined
                    }
                    step={field.type === "number" ? "1" : undefined}
                    maxLength={field.maxLength}
                    value={values[field.key] ?? ""}
                    onChange={(e) =>
                    setValues((previous) => ({
                        ...previous,
                        [field.key]: e.target.value,
                    }))
                    }
                />
                </label>
            ))}
            </div>

            <div className="form-actions">
            <button className="button" disabled={busy}>
                {busy ? "Saving..." : "Save record"}
            </button>
            </div>
        </form>

        <h3>Record history</h3>
        <ErrorBox retry={state.reload}>{state.error}</ErrorBox>

        {state.loading ? (
            <Loading />
        ) : rows(state.data).length ? (
            <div className="plantation-grid">
            {rows(state.data).map((record) => (
                <article className="plantation-card" key={recordId(record)}>
                <div className="plantation-card-content">
                    {display(record)}
                </div>
                </article>
            ))}
            </div>
        ) : (
            !state.error && (
            <Empty title="No records yet">
                Add the first record using the form above.
            </Empty>
            )
        )}

        <Pagination
            meta={state.data?.meta ?? state.data}
            page={page}
            setPage={setPage}
        />
        </section>
    );
    }

    function BatchHarvestHistory({ plantationId, batchId }) {
    const [page, setPage] = useState(1);

    const endpoint =
        `plantations/${plantationId}/harvests` +
        `?batchId=${encodeURIComponent(batchId)}&page=${page}`;

    const state = useApi(endpoint);
    const harvests = rows(state.data);

    return (
        <section className="panel">
        <h2>Batch harvest history</h2>

        <p>
            Harvests assigned to this planting batch.
            Multiple harvest dates can be recorded.
        </p>

        <ErrorBox retry={state.reload}>
            {state.error}
        </ErrorBox>

        {state.loading ? (
            <Loading />
        ) : state.error ? null : harvests.length === 0 ? (
            <Empty title="No harvests for this batch">
            Assign this batch when creating a harvest record.
            </Empty>
        ) : (
            <div className="table-wrap">
            <table>
                <thead>
                <tr>
                    <th>Harvest date</th>
                    <th>Quantity (kg)</th>
                    <th>Notes</th>
                </tr>
                </thead>

                <tbody>
                {harvests.map((record) => {
                    const harvest = attrs(record);

                    return (
                    <tr key={recordId(record)}>
                        <td>
                        {harvest.harvestDate
                            ? String(harvest.harvestDate).slice(0, 10)
                            : "â€”"}
                        </td>

                        <td>{harvest.quantityKg ?? "â€”"}</td>

                        <td>{harvest.notes || "â€”"}</td>
                    </tr>
                    );
                })}
                </tbody>
            </table>
            </div>
        )}

        <Pagination
            meta={state.data?.meta ?? state.data}
            page={page}
            setPage={setPage}
        />

        <Link
            className="button secondary small"
            to={`/harvests?plantation=${encodeURIComponent(plantationId)}`}
        >
            Manage harvest records
        </Link>
        </section>
    );
    }

    export default function PlantationBatchDetail() {
    const { batchId } = useParams();
    const [,, plantationId] = usePlantationSearchParams();

    const base = plantationId
        ? `plantations/${plantationId}/batches/${batchId}`
        : null;

    const state = useApi(base);
    const batch = state.data?.data;

    if (!plantationId) {
        return (
        <Empty title="Select a plantation">
            Open a planting batch from its plantation.
        </Empty>
        );
    }

    if (state.loading) return <Loading />;
    if (state.error) {
        return <ErrorBox retry={state.reload}>{state.error}</ErrorBox>;
    }
    if (!batch) return <Empty title="Batch not found" />;

    const minDate = batch.planted_at
        ? String(batch.planted_at).slice(0, 10)
        : undefined;

    return (
        <>
        <PageTitle
            title={batch.plot_label || `Batch ${batchId}`}
            description="Monitor plant population and seedling replacements."
        />

        <Link
            className="back-link"
            to={`/planting-batches?plantation=${encodeURIComponent(plantationId)}`}
        >
            Back to planting batches
        </Link>

        <section className="panel">
            <h2>Batch overview</h2>
            <p>Seeds planted: {batch.seeds_planted ?? 0}</p>
            <p>
            Initially transplanted: {batch.initial_transplanted_count ?? 0}
            </p>
            <p>
            Planting positions: {batch.planting_positions ?? "Not specified"}
            </p>
            <p className="muted">
            Replacements do not increase planting positions.
            Living plants are recorded through population observations.
            </p>
        </section>

        <RecordsSection
            title="Population monitoring"
            endpoint={`${base}/population-records`}
            minDate={minDate}
            fields={[
            { key: "recorded_at", label: "Observation date", type: "date" },
            {
                key: "germinated_count",
                label: "Germinated seedlings",
                type: "number",
                optional: true,
            },
            { key: "living_count", label: "Living plants", type: "number" },
            { key: "casualty_count", label: "Casualties", type: "number" },
            { key: "notes", label: "Notes", type: "text", optional: true },
            ]}
            display={(record) => (
            <>
                <h3>{String(record.recorded_at).slice(0, 10)}</h3>
                <p>Living plants: {record.living_count}</p>
                <p>Casualties: {record.casualty_count}</p>
                <p>
                Germinated: {record.germinated_count ?? "Not recorded"}
                </p>
                {record.notes && <p>{record.notes}</p>}
            </>
            )}
        />

        <RecordsSection
            title="Seedling replacements"
            endpoint={`${base}/replacement-records`}
            minDate={minDate}
            fields={[
            { key: "replaced_at", label: "Replacement date", type: "date" },
            {
                key: "quantity",
                label: "Replacement quantity",
                type: "number",
                min: 1,
            },
            {
                key: "reason",
                label: "Reason",
                type: "text",
                optional: true,
                maxLength: 150,
            },
            { key: "notes", label: "Notes", type: "text", optional: true },
            ]}
            display={(record) => (
            <>
                <h3>{String(record.replaced_at).slice(0, 10)}</h3>
                <p>Seedlings replaced: {record.quantity}</p>
                {record.reason && <p>Reason: {record.reason}</p>}
                {record.notes && <p>{record.notes}</p>}
            </>
            )}
        />

        <BatchHarvestHistory
            plantationId={plantationId}
            batchId={batchId}
        />
    </>
  );
}
