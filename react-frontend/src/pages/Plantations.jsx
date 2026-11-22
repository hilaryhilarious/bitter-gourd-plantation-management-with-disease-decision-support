import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowRight, CalendarDays, Leaf, MapPin, Plus, Search, Trash2,} from "../components/Icons";
import { useApi } from "../hooks/useApi";
import { useAuth } from "../context/AuthContext";
import { allPages, api, attrs, entity, label, message, recordId, rows,} from "../services/api";
import { Badge, ConfirmButton, DateText, Empty, ErrorBox, Field, Loading, Modal, Notice, PageTitle, Pagination,} from "../components/UI";

function PlantationForm({ record, close, saved }) {
  const auth = useAuth();
  const a = attrs(record);
  const [values, setValues] = useState({
    plantationName: a.plantationName || "",
    locationDescription: a.locationDescription || "",
    areaSqm: a.areaSqm || "",
    plantingDate: a.plantingDate || "",
    expectedHarvestDate: a.expectedHarvestDate || "",
    status: a.status || "active",
    caretakerId:
      record?.relationships?.caretaker?.data?.id || auth.user?.id || "",
    varietyId: record?.relationships?.variety?.data?.id || "",
  });
  const [caretakers, setCaretakers] = useState([]);
  const [varieties, setVarieties] = useState([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let live = true;
    Promise.all([
      allPages("crop-varieties"),
      auth.owner ? allPages("users") : Promise.resolve([]),
    ])
      .then(([v, users]) => {
        if (!live) return;
        setVarieties(v);
        setCaretakers(
          users.filter(
            (u) =>
              String(u.id) !== String(auth.user?.id) &&
              attrs(u).status !== "inactive" &&
              !attrs(u).deletedAt,
          ),
        );
      })
      .catch((e) => {
        if (live) setError(message(e));
      });
    return () => {
      live = false;
    };
  }, []);
  const field = (key, type = "text", required = true, extras = {}) => (
    <input
      {...extras}
      type={type}
      required={required}
      value={values[key]}
      onChange={(e) => setValues({ ...values, [key]: e.target.value })}
    />
  );
  return (
    <Modal
      title={record ? "Edit plantation" : "Create a plantation"}
      close={() => !busy && close()}
    >
      <p className="muted">
        One plantation record represents one growing cycle.
      </p>
      <ErrorBox>{error}</ErrorBox>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          const attributes = {
            plantationName: values.plantationName,
            locationDescription: values.locationDescription || null,
            areaSqm: Number(values.areaSqm),
            plantingDate: values.plantingDate,
            expectedHarvestDate: values.expectedHarvestDate || null,
            status: values.status,
          };
          const relationships = {
            variety: {
              data: { type: "cropVariety", id: Number(values.varietyId) },
            },
          };
          if (!record || auth.owner)
            relationships.caretaker = {
              data: { type: "user", id: Number(values.caretakerId) },
            };
          try {
            const payload = {
              data: { type: "plantation", attributes, relationships },
            };
            if (record) await api.patch(`plantations/${record.id}`, payload);
            else await api.post("plantations", payload);
            saved();
          } catch (err) {
            setError(message(err));
          } finally {
            setBusy(false);
          }
        }}
      >
        <Field label="Plantation name">
          {field("plantationName", "text", true, { maxLength: 150 })}
        </Field>
        <Field label="Location description">
          <textarea
            maxLength={255}
            value={values.locationDescription}
            onChange={(e) =>
              setValues({ ...values, locationDescription: e.target.value })
            }
          />
        </Field>
        <div className="form-grid">
          <Field label="Area (m²)">
            {field("areaSqm", "number", true, { min: 0.01, step: "0.01" })}
          </Field>
          <Field label="Crop variety">
            <select
              required
              value={values.varietyId}
              onChange={(e) =>
                setValues({ ...values, varietyId: e.target.value })
              }
            >
              <option value="">Select variety</option>
              {varieties.map((v) => (
                <option key={recordId(v)} value={recordId(v)}>
                  {label(v)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Planting date">{field("plantingDate", "date")}</Field>
          <Field label="Expected harvest date (optional)">
            {field("expectedHarvestDate", "date", false, {
              min: values.plantingDate,
            })}
          </Field>
        </div>
        {auth.owner && (
          <Field
            label="Assigned caretaker"
            hint="The backend accepts active caretaker accounts only."
          >
            <select
              value={values.caretakerId}
              required
              onChange={(e) =>
                setValues({ ...values, caretakerId: e.target.value })
              }
            >
              <option value="">Select caretaker</option>
              {caretakers.map((u) => (
                <option key={u.id} value={u.id}>
                  {label(u)}
                </option>
              ))}
            </select>
          </Field>
        )}
        <Field label="Status">
          <select
            value={values.status}
            onChange={(e) => setValues({ ...values, status: e.target.value })}
          >
            {["active", "completed", "archived"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </Field>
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
            {busy ? "Saving…" : "Save plantation"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function Plantations() {
  const { owner } = useAuth();
  const [page, setPage] = useState(1);
  const [trash, setTrash] = useState(false);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(undefined);
  const [notice, setNotice] = useState("");
  const state = useApi(`plantations${trash ? "/trash" : ""}?page=${page}`);
  const filtered = rows(state.data).filter((r) =>
    label(r).toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <>
      <PageTitle
        title="Manage plantations"
        description="Create plantations, manage assignments and inspect growing-cycle records."
        action={
          !trash && (
            <button className="button" onClick={() => setForm(null)}>
              <Plus size={18} />
              New plantation
            </button>
          )
        }
      />
      <Notice>{notice}</Notice>
      <div className="toolbar">
        <div className="search-box">
          <Search size={17} />
          <input
            aria-label="Search plantations on this page"
            placeholder="Search this page…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {owner && (
          <div className="segmented">
            <button
              className={!trash ? "selected" : ""}
              onClick={() => {
                setTrash(false);
                setPage(1);
              }}
            >
              Current
            </button>
            <button
              className={trash ? "selected" : ""}
              onClick={() => {
                setTrash(true);
                setPage(1);
              }}
            >
              <Trash2 size={15} />
              Trash
            </button>
          </div>
        )}
      </div>
      <ErrorBox retry={state.reload}>{state.error}</ErrorBox>
      {state.loading ? (
        <Loading />
      ) : (
        !state.error &&
        (filtered.length ? (
          <div className="plantation-grid">
            {filtered.map((record) => {
              const a = attrs(record);
              return (
                <article className="plantation-card" key={record.id}>
                  <div className="plantation-card-content">
                    <div className="plantation-card-title">
                      <h2>{a.plantationName}</h2>
                      <Badge>{trash ? "deleted" : a.status}</Badge>
                    </div>
                    <p className="location">
                      <MapPin size={14} />
                      {a.locationDescription || "Bitter-gourd growing cycle"}
                    </p>
                    <div className="plot-facts">
                      <span>
                        <strong>
                          {Number(a.areaSqm).toLocaleString()} <small>m²</small>
                        </strong>
                        Plantation area
                      </span>
                      <span>
                        <strong>
                          <DateText value={a.plantingDate} />
                        </strong>
                        Planted
                      </span>
                    </div>
                    <div className="card-actions">
                      {trash ? (
                        <ConfirmButton
                          description="Restore this plantation and make its existing records accessible again?"
                          onConfirm={async () => {
                            await api.post(`plantations/${record.id}/restore`);
                            state.reload();
                            setNotice("Plantation restored.");
                          }}
                        >
                          Restore
                        </ConfirmButton>
                      ) : (
                        <>
                          <Link
                            className="text-button"
                            to={`/plantations/${record.id}`}
                          >
                            Open plantation
                            <ArrowRight size={16} />
                          </Link>
                          <button
                            className="text-button muted"
                            onClick={async () => {
                              try {
                                setForm(
                                  entity(
                                    await api.get(`plantations/${record.id}`),
                                  ),
                                );
                              } catch (e) {
                                setNotice(message(e));
                              }
                            }}
                          >
                            Edit
                          </button>
                          <ConfirmButton
                            onConfirm={async () => {
                              await api.delete(`plantations/${record.id}`);
                              state.reload();
                              setNotice(
                                "Plantation moved to trash. Its history has been preserved.",
                              );
                            }}
                          />
                        </>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <Empty title={trash ? "Nothing in trash" : "No plantations found"}>
            Create a plantation to start recording its growing-cycle information.
          </Empty>
        ))
      )}
      <Pagination meta={state.data?.meta} page={page} setPage={setPage} />
      {form !== undefined && (
        <PlantationForm
          record={form}
          close={() => setForm(undefined)}
          saved={() => {
            setForm(undefined);
            state.reload();
            setNotice("Plantation saved.");
          }}
        />
      )}
    </>
  );
}

export function PlantationDetail() {
  const { id } = useParams();
  const state = useApi(`plantations/${id}?include=caretaker`);
  const record = state.data?.data;
  const a = attrs(record);
  if (state.loading) return <Loading />;
  return (
    <>
      <Link className="back-link" to="/plantations">
        ← Back to plantations
      </Link>
      <ErrorBox retry={state.reload}>{state.error}</ErrorBox>
      {record && (
        <>
          <PageTitle
            title={a.plantationName}
            description={
              a.locationDescription ||
              "Plantation details and growing-cycle records."
            }
            action={<Badge>{a.status}</Badge>}
          />
          <div className="detail-strip">
            <div>
              <small>Area</small>
              <strong>{a.areaSqm} m²</strong>
            </div>
            <div>
              <small>Planted</small>
              <strong>
                <DateText value={a.plantingDate} />
              </strong>
            </div>
            <div>
              <small>Expected harvest</small>
              <strong>
                <DateText value={a.expectedHarvestDate} />
              </strong>
            </div>
            <div>
              <small>Caretaker</small>
              <strong>
                {attrs(record.includes?.data || record.includes).name ||
                  `Account ${record.relationships?.caretaker?.data?.id || "—"}`}
              </strong>
            </div>
          </div>
          <div className="module-grid">
            {[
              [
                "classifications",
                "Leaf classification",
                "Review saved predictions and private leaf images.",
              ],
              [
                "observations",
                "Field observations",
                "Record pests and plant-health observations manually.",
              ],
              [
                "activities",
                "Farm activities",
                "Plan and track your maintenance work.",
              ],
              [
                "harvests",
                "Harvest records",
                "Record harvest dates and quantities.",
              ],
              [
                "advisor",
                "Maintenance advisor",
                "Read matching reviewed guidance.",
              ],
              [
                "planting-batches",
                "Planting batches",
                "Track seedlings, living plants, replacements, and harvests by batch.",
              ],
              [
                "planting-batches/dashboard",
                "Batch dashboard",
                "View batch totals, observed living plants, replacements, and harvest production.",
              ],
            ].map(([path, title, text]) => (
              <Link
                className="module-card"
                key={path}
                to={`/${path}?plantation=${id}`}
              >
                <Leaf size={23} />
                <h2>{title}</h2>
                <p>{text}</p>
                <ArrowUpRightIcon />
              </Link>
            ))}
          </div>
        </>
      )}
    </>
  );
}
function ArrowUpRightIcon() {
  return <ArrowRight className="module-arrow" size={20} />;
}
