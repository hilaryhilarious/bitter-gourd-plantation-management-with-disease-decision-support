import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  LoaderCircle,
  Plus,
  X,
} from "./Icons";
import {
  allPages,
  api,
  attrs,
  label,
  message,
  recordId,
} from "../services/api";

export function PageTitle({
  eyebrow = "FARM WORKSPACE",
  title,
  description,
  action,
}) {
  return (
    <div className="page-title">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}
export function ErrorBox({ children, retry }) {
  return children ? (
    <div role="alert" className="alert error">
      <AlertCircle size={18} />
      <div>{children}</div>
      {retry && (
        <button className="text-button" onClick={retry}>
          Try again
        </button>
      )}
    </div>
  ) : null;
}
export function Notice({ children }) {
  return children ? (
    <div role="status" className="alert success">
      {children}
    </div>
  ) : null;
}
export function Loading({ label: text = "Loading your farm workspace…" }) {
  return (
    <div className="loading" role="status">
      <LoaderCircle className="spin" size={22} />
      {text}
    </div>
  );
}
export function Empty({ title = "No records yet", children, action }) {
  return (
    <div className="empty">
      <div className="empty-mark">
        <Plus size={24} />
      </div>
      <h3>{title}</h3>
      <p>{children || "New records will appear here when you add them."}</p>
      {action}
    </div>
  );
}
export function Badge({ children }) {
  return (
    <span
      className={`badge ${String(children || "")
        .toLowerCase()
        .replace(/[^a-z]/g, "")}`}
    >
      {children || "—"}
    </span>
  );
}
export function DateText({ value, time = false }) {
  if (!value) return "—";
  const date = new Date(
    value.length === 10 ? `${value}T00:00:00` : value.replace(" ", "T"),
  );
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
        ...(time ? { hour: "numeric", minute: "2-digit" } : {}),
      });
}
export function Pagination({ meta, page, setPage }) {
  if (!meta || Number(meta.last_page) < 2) return null;
  return (
    <div className="pagination">
      <span>
        {meta.from || 0}–{meta.to || 0} of {meta.total}
      </span>
      <div>
        <button
          className="button secondary small"
          disabled={page <= 1}
          onClick={() => setPage(page - 1)}
        >
          <ArrowLeft size={15} />
          Previous
        </button>
        <span>
          Page {page} of {meta.last_page}
        </span>
        <button
          className="button secondary small"
          disabled={page >= Number(meta.last_page)}
          onClick={() => setPage(page + 1)}
        >
          Next
          <ArrowRight size={15} />
        </button>
      </div>
    </div>
  );
}
export function Modal({ title, children, close }) {
  const ref = useRef(null);
  const closeRef = useRef(close);
  closeRef.current = close;
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    const onCancel = (event) => {
      event.preventDefault();
      closeRef.current();
    };
    dialog.addEventListener("cancel", onCancel);
    return () => {
      dialog.removeEventListener("cancel", onCancel);
      dialog.close();
    };
  }, []);
  return (
    <dialog ref={ref} className="modal" aria-label={title}>
      <div className="modal-heading">
        <h2>{title}</h2>
        <button
          className="icon-button"
          onClick={close}
          aria-label="Close dialog"
        >
          <X size={21} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function ConfirmButton({
  onConfirm,
  children = "Delete",
  className = "text-button danger",
  description = "This record will be moved to trash.",
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <>
      <button className={className} onClick={() => setOpen(true)}>
        {children}
      </button>
      {open && (
        <Modal title="Confirm action" close={() => !busy && setOpen(false)}>
          <p className="muted">{description}</p>
          <ErrorBox>{error}</ErrorBox>
          <div className="form-actions">
            <button
              className="button secondary"
              disabled={busy}
              onClick={() => setOpen(false)}
            >
              Cancel
            </button>
            <button
              className="button danger-fill"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await onConfirm();
                  setOpen(false);
                } catch (e) {
                  setError(message(e));
                } finally {
                  setBusy(false);
                }
              }}
            >
              {busy ? "Working…" : "Confirm"}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
export function Field({ label: text, children, hint }) {
  return (
    <label className="field">
      <span>{text}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}
export function PlantationPicker({ value, onChange, disabled = false, language = "en" }) {
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let live = true;
    allPages("plantations")
      .then((data) => {
        if (live) setItems(data);
      })
      .catch((e) => {
        if (live) setError(message(e));
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, []);
  return (
    <div className="plantation-picker">
      <Field label={language === "fil" ? "Taniman" : "Plantation"}>
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={loading || disabled}
        >
          <option value="">
            {language === "fil"
              ? (loading ? "Kinukuha ang mga taniman…" : "Pumili ng taniman")
              : (loading ? "Loading plantations…" : "Choose a plantation")}
          </option>
          {items.map((record) => (
            <option key={recordId(record)} value={recordId(record)}>
              {label(record)} · {attrs(record).status}
            </option>
          ))}
        </select>
      </Field>
      <ErrorBox>{error}</ErrorBox>
      {!loading && !error && !items.length && (
        <p className="muted">
          Create a plantation first, or ask the owner to assign one to you.
        </p>
      )}
    </div>
  );
}
export function PrivateImage({ plantationId, classificationId, alt }) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    let objectUrl;
    setUrl("");
    setError("");
    api
      .get(
        `plantations/${plantationId}/classifications/${classificationId}/image`,
        { responseType: "blob", signal: controller.signal },
      )
      .then(({ data }) => {
        if (!controller.signal.aborted) {
          objectUrl = URL.createObjectURL(data);
          setUrl(objectUrl);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError("The private image could not be loaded.");
      });
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [plantationId, classificationId]);
  return error ? (
    <ErrorBox>{error}</ErrorBox>
  ) : url ? (
    <img className="leaf-preview" src={url} alt={alt} />
  ) : (
    <Loading label="Loading private image…" />
  );
}
