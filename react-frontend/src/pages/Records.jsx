import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Plus, Trash2 } from "../components/Icons";
import { useApi } from "../hooks/useApi";
import { useAuth } from "../context/AuthContext";
import { allPages, api, attrs, label, message, recordId, rows,} from "../services/api";
import { Badge, ConfirmButton, DateText, Empty, ErrorBox, Field, Loading, Modal, Notice, PageTitle, Pagination, PlantationPicker,} from "../components/UI";

const configs = {
  observations: {
    title: "Field observations",
    singular: "observation",
    description:
      "Record pest and plant-health observations from your field checks.",
    reference: "observation-types",
    typeKey: "observationTypeId",
    fields: [
      ["observationTypeId", "Observation type", "reference", true],
      ["severity", "Severity", ["low", "moderate", "high"], true],
      ["affectedAreaDescription", "Affected area", "text"],
      ["observedAt", "Observed at", "datetime-local", true],
      ["notes", "Notes", "textarea"],
      ["actionTaken", "Action taken", "textarea"],
    ],
  },
  activities: {
    title: "Farm activities",
    singular: "activity",
    description:
      "Plan maintenance work and keep a clear record of its completion.",
    reference: "activity-types",
    typeKey: "activityTypeId",
    fields: [
      ["activityTypeId", "Activity type", "reference", true],
      ["scheduledAt", "Scheduled at", "datetime-local", true],
      ["status", "Status", ["planned", "completed", "cancelled"], true],
      ["completedAt", "Completed at", "datetime-local"],
      ["notes", "Notes", "textarea"],
    ],
  },
  harvests: {
    title: "Harvest records",
    singular: "harvest",
    description:
      "Track harvest dates and bitter-gourd quantities in kilograms.",
    fields: [
      ["harvestDate", "Harvest date", "date", true],
      ["quantityKg", "Quantity (kg)", "number", true],
      ["notes", "Notes", "textarea"],
    ],
  },
};
function typeId(record, key) {
  const a = attrs(record);
  const name = key === "observationTypeId" ? "observationType" : "activityType";
  return (
    a[key] ??
    a[name]?.id ??
    record?.[name]?.id ??
    record?.relationships?.[name]?.data?.id ??
    ""
  );
}
function typeName(record, kind) {
  const name = kind === "observations" ? "observationType" : "activityType";
  const type =
    attrs(record)[name] ||
    record?.[name] ||
    record?.relationships?.[name]?.data;
  return (
    type?.name ||
    type?.observationName ||
    type?.activityName ||
    (type?.attributes && label(type)) ||
    `Type ${typeId(record, configs[kind].typeKey)}`
  );
}
function localDateTime(value) {
  if (!value) return "";
  const date = new Date(String(value).replace(" ", "T"));
  if (Number.isNaN(date.getTime())) return "";
  const p = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}T${p(date.getHours())}:${p(date.getMinutes())}`;
}

function RecordForm({ kind, plantation, record, close, saved }) {
  const config = configs[kind];
  const a = attrs(record);
  const [values, setValues] = useState(
    Object.fromEntries(
      config.fields.map(([key, , type]) => [
        key,
        key === config.typeKey
          ? typeId(record, key)
          : type === "datetime-local"
            ? localDateTime(a[key])
            : (a[key] ??
              (key === "severity" ? "low" : key === "status" ? "planned" : "")),
      ]),
    ),
  );
  const [types, setTypes] = useState([]);
  const [harvestBatches, setHarvestBatches] = useState([]);
  const [batchLoading, setBatchLoading] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!config.reference) return;
    let live = true;
    allPages(config.reference)
      .then((data) => {
        if (live) setTypes(data);
      })
      .catch((e) => {
        if (live) setError(message(e));
      });
    return () => {
      live = false;
    };
  }, [kind]);
  useEffect(() => {
    if (kind !== "harvests" || !plantation) return;

    let active = true;
    setBatchLoading(true);

    allPages(`plantations/${plantation}/batches`)
      .then((data) => {
        if (active) setHarvestBatches(data);
      })
      .catch((err) => {
        if (active) setError(message(err));
      })
      .finally(() => {
        if (active) setBatchLoading(false);
      });

    return () => {
      active = false;
    };
  }, [kind, plantation]);
  return (
    <Modal
      title={`${record ? "Edit" : "New"} ${config.singular}`}
      close={() => !busy && close()}
    >
      <ErrorBox>{error}</ErrorBox>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          const attributes = {};
          for (const [key, , type] of config.fields) {
            const value = values[key];
            attributes[key] =
              type === "datetime-local"
                ? value
                  ? new Date(value).toISOString().slice(0, 19).replace("T", " ")
                  : null
                : type === "number" || type === "reference"
                  ? Number(value)
                  : value || null;
          }
          if (kind === "activities" && attributes.status !== "completed")
            attributes.completedAt = null;
          if (kind === "harvests") {
            const selectedBatchId = values.batchId ?? a.batchId ?? "";

            attributes.batchId = selectedBatchId
              ? Number(selectedBatchId)
              : null;
          }
          try {
            const payload = { data: { type: config.singular, attributes } };
            const path = `plantations/${plantation}/${kind}`;
            if (record) await api.patch(`${path}/${record.id}`, payload);
            else await api.post(path, payload);
            saved();
          } catch (err) {
            setError(message(err));
          } finally {
            setBusy(false);
          }
        }}
      >
        <div className="form-grid">
          {kind === "harvests" && (
            <Field
              label="Planting batch"
              hint="Optional. Existing harvests can remain unassigned."
            >
              <select
                value={values.batchId ?? a.batchId ?? ""}
                disabled={batchLoading || busy}
                onChange={(e) =>
                  setValues({
                    ...values,
                    batchId: e.target.value,
                  })
                }
              >
                <option value="">Unassigned harvest</option>

                {harvestBatches.map((batch) => (
                  <option
                    key={recordId(batch)}
                    value={recordId(batch)}
                  >
                    {attrs(batch).plot_label ||
                      `Batch ${recordId(batch)}`}
                  </option>
                ))}
              </select>
            </Field>
          )}
          {config.fields.map(([key, title, type, required]) => (
            <Field
              key={key}
              label={title}
              hint={
                key === "completedAt"
                  ? "Required for completed activities; cleared for other statuses."
                  : null
              }
            >
              {type === "textarea" ? (
                <textarea
                  value={values[key]}
                  onChange={(e) =>
                    setValues({ ...values, [key]: e.target.value })
                  }
                />
              ) : Array.isArray(type) || type === "reference" ? (
                <select
                  required={required}
                  value={values[key]}
                  onChange={(e) =>
                    setValues({ ...values, [key]: e.target.value })
                  }
                >
                  {type === "reference" && (
                    <option value="">Select a type</option>
                  )}
                  {type === "reference"
                    ? types.map((t) => (
                        <option key={recordId(t)} value={recordId(t)}>
                          {attrs(t).category
                            ? `${attrs(t).category.replace("_", " ")} · `
                            : ""}
                          {label(t)}
                        </option>
                      ))
                    : type.map((v) => <option key={v}>{v}</option>)}
                </select>
              ) : (
                <input
                  type={type}
                  required={
                    required ||
                    (key === "completedAt" && values.status === "completed")
                  }
                  disabled={
                    key === "completedAt" && values.status !== "completed"
                  }
                  value={values[key]}
                  min={type === "number" ? "0.001" : undefined}
                  step={type === "number" ? "0.001" : undefined}
                  maxLength={
                    key === "affectedAreaDescription" ? 255 : undefined
                  }
                  onChange={(e) =>
                    setValues({ ...values, [key]: e.target.value })
                  }
                />
              )}
            </Field>
          ))}
        </div>
        <div className="form-actions">
          <button
            className="button secondary"
            type="button"
            disabled={busy}
            onClick={close}
          >
            Cancel
          </button>
          <button className="button" disabled={busy}>
            {busy ? "Saving…" : "Save record"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function Records({ kind }) {
  const config = configs[kind];
  const { owner } = useAuth();
  const [params, setParams] = useSearchParams();
  const plantation = params.get("plantation") || "";
  const [page, setPage] = useState(1);
  const [trash, setTrash] = useState(false);
  const [form, setForm] = useState(undefined);
  const [notice, setNotice] = useState("");
  const path = plantation ? `plantations/${plantation}/${kind}` : null;
  const state = useApi(
    path ? `${path}${trash ? "/trash" : ""}?page=${page}` : null,
  );
  useEffect(() => {
    setPage(1);
    setTrash(false);
    setNotice("");
    setForm(undefined);
  }, [kind, plantation]);
  const save = () => {
    setForm(undefined);
    state.reload();
    setNotice("Record saved.");
  };
  return (
    <>
      <PageTitle
        title={config.title}
        description={config.description}
        action={
          plantation &&
          !trash && (
            <button className="button" onClick={() => setForm(null)}>
              <Plus size={18} />
              New {config.singular}
            </button>
          )
        }
      />
      <PlantationPicker
        value={plantation}
        onChange={(value) => setParams(value ? { plantation: value } : {})}
      />
      <Notice>{notice}</Notice>
      {plantation ? (
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>{trash ? "Deleted records" : "Record history"}</h2>
              <p>
                {kind === "observations"
                  ? "Manual field entries, separate from AI leaf classifications."
                  : "Saved records for the selected plantation."}
              </p>
            </div>
            {owner && (
              <button
                className="button secondary small"
                onClick={() => {
                  setTrash(!trash);
                  setPage(1);
                }}
              >
                <Trash2 size={15} />
                {trash ? "Back to current" : "View trash"}
              </button>
            )}
          </div>
          <ErrorBox retry={state.reload}>{state.error}</ErrorBox>
          {state.loading ? (
            <Loading />
          ) : (
            !state.error &&
            (rows(state.data).length ? (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>{kind === "harvests" ? "Harvest date" : "Type"}</th>
                      <th>
                        {kind === "harvests"
                          ? "Quantity"
                          : kind === "observations"
                            ? "Severity"
                            : "Status"}
                      </th>
                      <th>{kind === "harvests" ? "Notes" : "Date & time"}</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows(state.data).map((record) => {
                      const a = attrs(record);
                      return (
                        <tr key={record.id}>
                          <td>
                            {kind === "harvests" ? (
                              <DateText value={a.harvestDate} />
                            ) : (
                              <>
                                <strong>{typeName(record, kind)}</strong>
                                <small className="cell-subtext">
                                  {a.notes || a.affectedAreaDescription || "—"}
                                </small>
                              </>
                            )}
                          </td>
                          <td>
                            {kind === "harvests" ? (
                              `${a.quantityKg} kg`
                            ) : (
                              <Badge>{a.severity || a.status}</Badge>
                            )}
                          </td>
                          <td>
                            {kind === "harvests" ? (
                              a.notes || "—"
                            ) : (
                              <DateText
                                value={a.observedAt || a.scheduledAt}
                                time
                              />
                            )}
                          </td>
                          <td>
                            <div className="row-actions">
                              {trash ? (
                                <ConfirmButton
                                  description="Restore this record?"
                                  onConfirm={async () => {
                                    await api.post(
                                      `${path}/${record.id}/restore`,
                                    );
                                    state.reload();
                                  }}
                                >
                                  Restore
                                </ConfirmButton>
                              ) : (
                                <>
                                  <button
                                    className="text-button"
                                    onClick={() => setForm(record)}
                                  >
                                    Edit
                                  </button>
                                  <ConfirmButton
                                    onConfirm={async () => {
                                      await api.delete(`${path}/${record.id}`);
                                      state.reload();
                                      setNotice("Record moved to trash.");
                                    }}
                                  />
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty title={`No ${trash ? "deleted " : ""}${kind} yet`} />
            ))
          )}
          <Pagination
            meta={state.data?.meta ?? state.data}
            page={page}
            setPage={setPage}
          />
        </section>
      ) : (
        <Empty title="Choose a plantation">
          Select a growing cycle to view and manage its records.
        </Empty>
      )}
      {form !== undefined && (
        <RecordForm
          kind={kind}
          plantation={plantation}
          record={form}
          close={() => setForm(undefined)}
          saved={save}
        />
      )}
    </>
  );
}
