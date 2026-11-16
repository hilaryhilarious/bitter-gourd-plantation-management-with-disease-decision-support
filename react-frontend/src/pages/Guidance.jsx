import { useEffect, useState } from "react";
import { Plus, Trash2 } from "../components/Icons";
import { useAuth } from "../context/AuthContext";
import { useApi } from "../hooks/useApi";
import {
  allPages,
  api,
  attrs,
  label,
  message,
  recordId,
  rows,
} from "../services/api";
import {
  ConfirmButton,
  DateText,
  Empty,
  ErrorBox,
  Field,
  Loading,
  Modal,
  Notice,
  PageTitle,
  Pagination,
} from "../components/UI";
import { GuidanceCard } from "./Advisor";

function relationItems(record, key, alternate) {
  const value =
    record?.relationships?.[key] ?? record?.relationships?.[alternate];
  return Array.isArray(value)
    ? value
    : Array.isArray(value?.data)
      ? value.data
      : [];
}
function GuidanceForm({ record, close, saved }) {
  const a = attrs(record);
  const [values, setValues] = useState({
    title: a.title || "",
    category: a.category || "general",
    guidanceText: a.guidanceText || "",
    sourceReference: a.sourceReference || "",
  });
  const [references, setReferences] = useState({
    diseases: [],
    observations: [],
    activities: [],
  });
  const [diseases, setDiseases] = useState(
    relationItems(record, "diseaseClassIds", "diseaseClasses").map((r) =>
      String(r.id ?? r),
    ),
  );
  const [activities, setActivities] = useState(
    relationItems(record, "activityTypeIds", "activityTypes").map((r) =>
      String(r.id ?? r),
    ),
  );
  const [observations, setObservations] = useState(
    Object.fromEntries(
      relationItems(record, "observationTypes", "observations").map((r) => [
        String(r.id),
        r.minimumSeverity ||
          r.attributes?.minimumSeverity ||
          r.pivot?.minimum_severity ||
          "low",
      ]),
    ),
  );
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let live = true;
    Promise.all([
      allPages("disease-classes"),
      allPages("observation-types"),
      allPages("activity-types"),
    ])
      .then(([d, o, t]) => {
        if (live) {
          setReferences({ diseases: d, observations: o, activities: t });
          setReady(true);
        }
      })
      .catch((e) => {
        if (live) setError(message(e));
      });
    return () => {
      live = false;
    };
  }, []);
  const multiselect = (items, selected, setter) => (
    <select
      multiple
      size={Math.min(5, Math.max(2, items.length))}
      value={selected}
      onChange={(e) =>
        setter(Array.from(e.target.selectedOptions, (o) => o.value))
      }
    >
      {items.map((r) => (
        <option key={recordId(r)} value={recordId(r)}>
          {label(r)}
        </option>
      ))}
    </select>
  );
  return (
    <Modal
      title={record ? "Edit guidance draft" : "New guidance draft"}
      close={() => !busy && close()}
    >
      <p className="muted">
        Saving creates a draft and clears previous publication review. Publish
        separately after checking the content and source.
      </p>
      <ErrorBox>{error}</ErrorBox>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          const payload = {
            data: {
              type: "guidance",
              attributes: values,
              relationships: {
                diseaseClassIds: diseases.map(Number),
                activityTypeIds: activities.map(Number),
                observationTypes: Object.entries(observations).map(
                  ([id, minimumSeverity]) => ({
                    id: Number(id),
                    minimumSeverity,
                  }),
                ),
              },
            },
          };
          try {
            if (record) await api.patch(`guidance/${record.id}`, payload);
            else await api.post("guidance", payload);
            saved();
          } catch (err) {
            setError(message(err));
          } finally {
            setBusy(false);
          }
        }}
      >
        <Field label="Title">
          <input
            required
            maxLength={150}
            value={values.title}
            onChange={(e) => setValues({ ...values, title: e.target.value })}
          />
        </Field>
        <Field label="Category">
          <select
            value={values.category}
            onChange={(e) => setValues({ ...values, category: e.target.value })}
          >
            {[
              "general",
              "disease",
              "pest",
              "plant_health",
              "maintenance",
              "harvest",
            ].map((s) => (
              <option key={s} value={s}>
                {s.replace("_", " ")}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Guidance text">
          <textarea
            required
            rows={5}
            value={values.guidanceText}
            onChange={(e) =>
              setValues({ ...values, guidanceText: e.target.value })
            }
          />
        </Field>
        <Field label="Source reference">
          <textarea
            required
            value={values.sourceReference}
            onChange={(e) =>
              setValues({ ...values, sourceReference: e.target.value })
            }
          />
        </Field>
        {ready && (
          <details className="link-settings" open>
            <summary>Advisor matching rules</summary>
            <p className="muted">
              General guidance is included automatically. Other guidance needs
              matching links. Hold Ctrl or Cmd to choose several options.
            </p>
            <Field label="Disease classes">
              {multiselect(references.diseases, diseases, setDiseases)}
            </Field>
            <Field label="Planned activity types">
              {multiselect(references.activities, activities, setActivities)}
            </Field>
            <span className="field-label">
              Observation types and minimum severity
            </span>
            <div className="observation-links">
              {references.observations.map((r) => {
                const id = recordId(r);
                return (
                  <div key={id}>
                    <label className="check-label">
                      <input
                        type="checkbox"
                        checked={id in observations}
                        onChange={(e) => {
                          const next = { ...observations };
                          if (e.target.checked) next[id] = "low";
                          else delete next[id];
                          setObservations(next);
                        }}
                      />
                      {label(r)}
                    </label>
                    {id in observations && (
                      <select
                        aria-label={`Minimum severity for ${label(r)}`}
                        value={observations[id]}
                        onChange={(e) =>
                          setObservations({
                            ...observations,
                            [id]: e.target.value,
                          })
                        }
                      >
                        {["low", "moderate", "high"].map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    )}
                  </div>
                );
              })}
            </div>
          </details>
        )}
        <div className="form-actions">
          <button
            className="button secondary"
            type="button"
            disabled={busy}
            onClick={close}
          >
            Cancel
          </button>
          <button className="button" disabled={busy || !ready}>
            {busy ? "Saving…" : "Save draft"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
export default function Guidance() {
  const { owner } = useAuth();
  const [page, setPage] = useState(1);
  const [trash, setTrash] = useState(false);
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(undefined);
  const [view, setView] = useState(null);
  const [notice, setNotice] = useState("");
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState({ loading: true, error: "", items: [] });
  useEffect(() => {
    let live = true;
    setState({ loading: true, error: "", items: [] });
    allPages(`guidance${trash ? "/trash" : ""}`)
      .then((items) => {
        if (live) setState({ loading: false, error: "", items });
      })
      .catch((error) => {
        if (live)
          setState({ loading: false, error: message(error), items: [] });
      });
    return () => {
      live = false;
    };
  }, [trash, revision]);
  const reload = () => setRevision((n) => n + 1);
  const filtered = state.items.filter((r) => {
    const a = attrs(r);
    return (
      (!category || a.category === category) &&
      [a.title, a.category, a.guidanceText, a.sourceReference]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase())
    );
  });
  const shown = filtered.slice((page - 1) * 15, page * 15);
  const meta = {
    last_page: Math.max(1, Math.ceil(filtered.length / 15)),
    total: filtered.length,
    from: filtered.length ? (page - 1) * 15 + 1 : 0,
    to: Math.min(page * 15, filtered.length),
  };
  const total = state.loading ? undefined : state.items.length;
  const published = state.loading
    ? undefined
    : state.items.filter((r) => attrs(r).isActive).length;
  const drafts = state.loading
    ? undefined
    : state.items.filter((r) => !attrs(r).isActive).length;
  const needsReview = state.loading
    ? undefined
    : state.items.filter((r) => !attrs(r).reviewedAt).length;
  return (
    <>
      <PageTitle
        title={owner ? "Guidance management" : "Guidance"}
        description={
          owner
            ? "Maintain reviewed information and record-based guidance"
            : "Read published guidance for your plantation work"
        }
        action={
          owner &&
          !trash && (
            <button className="button" onClick={() => setForm(null)}>
              <Plus size={17} />
              New guidance
            </button>
          )
        }
      />
      <p className="record-date">
        Live records ·{" "}
        {new Date().toLocaleDateString(undefined, {
          day: "2-digit",
          month: "long",
          year: "numeric",
        })}
      </p>
      <Notice>{notice}</Notice>
      {!trash && (
        <div className="stats-grid document-stats">
          {[
            ["Guidance topics", total],
            ["Published entries", published],
            ...(owner
              ? [
                  ["Draft entries", drafts],
                  ["Needs review", needsReview],
                ]
              : []),
          ].map(([title, value]) => (
            <div className="stat-card" key={title}>
              <span>{title}</span>
              <strong>{value ?? "—"}</strong>
            </div>
          ))}
        </div>
      )}
      <section className="panel monitoring-panel">
        <div className="guidance-management-heading">
          <h2>{trash ? "Deleted guidance" : "Guidance management"}</h2>
          {owner && (
            <button
              className="button secondary small"
              onClick={() => {
                setTrash(!trash);
                setPage(1);
              }}
            >
              <Trash2 size={14} />
              {trash ? "Back to current" : "View trash"}
            </button>
          )}
        </div>
        <div className="monitoring-toolbar">
          <input
            aria-label="Search guidance"
            placeholder="Search records…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          <select
            aria-label="Filter guidance category"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All categories</option>
            {[
              "general",
              "disease",
              "pest",
              "plant_health",
              "maintenance",
              "harvest",
            ].map((c) => (
              <option key={c} value={c}>
                {c.replace("_", " ")}
              </option>
            ))}
          </select>
        </div>
        <ErrorBox retry={reload}>{state.error}</ErrorBox>
        {state.loading ? (
          <Loading />
        ) : (
          !state.error &&
          (shown.length ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Topic</th>
                    <th>Category</th>
                    <th>Status</th>
                    <th>Updated</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((r) => {
                    const a = attrs(r);
                    return (
                      <tr key={r.id}>
                        <td className="guidance-table-text">{a.title}</td>
                        <td>
                          {a.category === "maintenance"
                            ? "Plantation maintenance"
                            : a.category?.replace("_", " ")}
                        </td>
                        <td>
                          {trash
                            ? "Deleted"
                            : a.isActive
                              ? "Reviewed / published"
                              : "Draft"}
                        </td>
                        <td>
                          <DateText value={a.updatedAt} />
                        </td>
                        <td>
                          <div className="row-actions">
                            <button
                              className="text-button"
                              onClick={() => setView(r)}
                            >
                              View
                            </button>
                            {owner &&
                              (trash ? (
                                <ConfirmButton
                                  description="Restore this guidance as a draft?"
                                  onConfirm={async () => {
                                    await api.post(`guidance/${r.id}/restore`);
                                    reload();
                                  }}
                                >
                                  Restore
                                </ConfirmButton>
                              ) : (
                                <>
                                  <button
                                    className="text-button"
                                    onClick={() => setForm(r)}
                                  >
                                    Edit
                                  </button>
                                  {!a.isActive && (
                                    <ConfirmButton
                                      className="text-button"
                                      description="Confirm that you reviewed this guidance and its source before publishing."
                                      onConfirm={async () => {
                                        await api.post(
                                          `guidance/${r.id}/publish`,
                                        );
                                        reload();
                                        setNotice(
                                          "Guidance reviewed and published.",
                                        );
                                      }}
                                    >
                                      Publish
                                    </ConfirmButton>
                                  )}
                                  <ConfirmButton
                                    onConfirm={async () => {
                                      await api.delete(`guidance/${r.id}`);
                                      reload();
                                    }}
                                  />
                                </>
                              ))}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty title="No matching guidance" />
          ))
        )}
      </section>
      <Pagination meta={meta} page={page} setPage={setPage} />
      {form !== undefined && (
        <GuidanceForm
          record={form}
          close={() => setForm(undefined)}
          saved={() => {
            setForm(undefined);
            reload();
            setNotice("Draft saved. Review and publish it when ready.");
          }}
        />
      )}
      {view && (
        <Modal title="Guidance details" close={() => setView(null)}>
          <GuidanceCard record={view} />
        </Modal>
      )}
    </>
  );
}
