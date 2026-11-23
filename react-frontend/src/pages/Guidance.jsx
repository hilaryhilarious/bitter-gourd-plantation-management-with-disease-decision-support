import { SummaryCards } from "../components/MonitoringTable";
import { useLanguage } from "../context/LanguageContext";
import { guidanceCategory } from "../services/guidanceLanguage";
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
  const { t } = useLanguage();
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
      title={record ? t("Edit guidance draft", "I-edit ang draft ng gabay") : t("New guidance draft", "Bagong draft ng gabay")}
      close={() => !busy && close()}
    >
      <p className="muted">
        {t("Saving creates a draft. Review its content and source before publishing.", "Mase-save ito bilang draft. Suriin ang nilalaman at sanggunian bago ilathala.")}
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
        <Field label={t("Title", "Pamagat")}>
          <input
            required
            maxLength={150}
            value={values.title}
            onChange={(e) => setValues({ ...values, title: e.target.value })}
          />
        </Field>
        <Field label={t("Category", "Kategorya")}>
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
                {guidanceCategory(s, t)}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t("Guidance text", "Nilalaman ng gabay")}>
          <textarea
            required
            rows={5}
            value={values.guidanceText}
            onChange={(e) =>
              setValues({ ...values, guidanceText: e.target.value })
            }
          />
        </Field>
        <Field label={t("Source reference", "Sanggunian")}>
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
            <summary>{t("Advisor matching rules", "Mga panuntunan sa pagpili ng gabay")}</summary>
            <p className="muted">
              {t("General guidance is included automatically. Link other guidance to matching records. Hold Ctrl or Cmd to select multiple options.", "Awtomatikong kasama ang pangkalahatang gabay. Iugnay ang ibang gabay sa katugmang tala. Pindutin ang Ctrl o Cmd upang makapili ng higit sa isa.")}
            </p>
            <Field label={t("Disease classes", "Mga uri ng sakit")}>
              {multiselect(references.diseases, diseases, setDiseases)}
            </Field>
            <Field label={t("Planned activity types", "Mga uri ng nakaplanong gawain")}>
              {multiselect(references.activities, activities, setActivities)}
            </Field>
            <span className="field-label">
              {t("Observation types and minimum severity", "Mga uri ng obserbasyon at pinakamababang antas ng tindi")}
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
            {t("Cancel", "Kanselahin")}
          </button>
          <button className="button" disabled={busy || !ready}>
            {busy ? t("Saving…", "Sine-save…") : t("Save draft", "I-save ang draft")}
          </button>
        </div>
      </form>
    </Modal>
  );
}
export default function Guidance() {
  const { owner } = useAuth();
  const { language, t } = useLanguage();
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
        title={owner ? t("Guidance management", "Pamamahala ng gabay") : t("Guidance", "Gabay")}
        description={
          owner
            ? t("Maintain reviewed information and record-based guidance", "Pamahalaan ang nasuring impormasyon at gabay batay sa mga tala")
            : t("Read published guidance for your plantation work", "Basahin ang nailathalang gabay para sa mga gawain sa taniman")
        }
        action={
          owner &&
          !trash && (
            <button className="button" onClick={() => setForm(null)}>
              <Plus size={17} />
              {t("New guidance", "Bagong gabay")}
            </button>
          )
        }
      />
      <p className="record-date">
        {t("Live records", "Kasalukuyang mga tala")} ·{" "}
        {new Date().toLocaleDateString(language === "fil" ? "fil-PH" : undefined, {
          day: "2-digit",
          month: "long",
          year: "numeric",
        })}
      </p>
      <Notice>{notice}</Notice>
      {!trash && (
        <SummaryCards items={[
          [t("Guidance topics", "Mga paksa ng gabay"), total, "book-alt"],
          [t("Published entries", "Mga nailathala"), published, "check-circle"],
          ...(owner ? [
            [t("Draft entries", "Mga draft"), drafts, "document"],
            [t("Needs review", "Kailangang suriin"), needsReview, "exclamation"],
          ] : []),
        ]} />
      )}
      <section className="panel monitoring-panel">
        <div className="guidance-management-heading">
          <h2>{trash ? t("Deleted guidance", "Mga tinanggal na gabay") : t("Guidance management", "Pamamahala ng gabay")}</h2>
          {owner && (
            <button
              className="button secondary small"
              onClick={() => {
                setTrash(!trash);
                setPage(1);
              }}
            >
              <Trash2 size={14} />
              {trash ? t("Back to current", "Bumalik sa kasalukuyang gabay") : t("View trash", "Tingnan ang mga tinanggal")}
            </button>
          )}
        </div>
        <div className="monitoring-toolbar">
          <input
            aria-label={t("Search guidance", "Maghanap ng gabay")}
            placeholder={t("Search records…", "Maghanap ng tala…")}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          <select
            aria-label={t("Filter guidance category", "Salain ayon sa kategorya")}
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
          >
            <option value="">{t("All categories", "Lahat ng kategorya")}</option>
            {[
              "general",
              "disease",
              "pest",
              "plant_health",
              "maintenance",
              "harvest",
            ].map((c) => (
              <option key={c} value={c}>
                {guidanceCategory(c, t)}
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
                    <th>{t("Topic", "Paksa")}</th>
                    <th>{t("Category", "Kategorya")}</th>
                    <th>{t("Status", "Katayuan")}</th>
                    <th>{t("Updated", "Huling update")}</th>
                    <th>{t("Action", "Aksyon")}</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((r) => {
                    const a = attrs(r);
                    return (
                      <tr key={r.id}>
                        <td className="guidance-table-text">{a.title}</td>
                        <td>
                          {guidanceCategory(a.category, t)}
                        </td>
                        <td>
                          {trash
                            ? t("Deleted", "Tinanggal")
                            : a.isActive
                              ? t("Reviewed / published", "Nasuri / nailathala")
                              : t("Draft", "Draft")}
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
                              {t("View", "Tingnan")}
                            </button>
                            {owner &&
                              (trash ? (
                                <ConfirmButton
                                  description={t("Restore this guidance as a draft?", "Ibalik ang gabay bilang draft?")}
                                  onConfirm={async () => {
                                    await api.post(`guidance/${r.id}/restore`);
                                    reload();
                                  }}
                                >
                                  {t("Restore", "Ibalik")}
                                </ConfirmButton>
                              ) : (
                                <>
                                  <button
                                    className="text-button"
                                    onClick={() => setForm(r)}
                                  >
                                    {t("Edit", "I-edit")}
                                  </button>
                                  {!a.isActive && (
                                    <ConfirmButton
                                      className="text-button"
                                      description={t("Confirm that you reviewed this guidance and its source before publishing.", "Tiyaking nasuri mo ang gabay at sanggunian bago ito ilathala.")}
                                      onConfirm={async () => {
                                        await api.post(
                                          `guidance/${r.id}/publish`,
                                        );
                                        reload();
                                        setNotice(
                                          t("Guidance reviewed and published.", "Nasuri at nailathala na ang gabay."),
                                        );
                                      }}
                                    >
                                      {t("Publish", "Ilathala")}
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
            <Empty title={t("No matching guidance", "Walang katugmang gabay")} />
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
            setNotice(t("Draft saved. Review and publish it when ready.", "Nai-save ang draft. Suriin at ilathala ito kapag handa na."));
          }}
        />
      )}
      {view && (
        <Modal title={t("Guidance details", "Detalye ng gabay")} close={() => setView(null)}>
          <GuidanceCard record={view} />
        </Modal>
      )}
    </>
  );
}
