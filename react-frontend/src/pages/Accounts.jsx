import { useState } from "react";
import { Navigate } from "react-router-dom";
import { Plus, Users } from "../components/Icons";
import { useAuth } from "../context/AuthContext";
import { useApi } from "../hooks/useApi";
import { api, attrs, message, rows } from "../services/api";
import {
  Badge,
  ConfirmButton,
  Empty,
  ErrorBox,
  Field,
  Loading,
  Modal,
  Notice,
  PageTitle,
  Pagination,
} from "../components/UI";

function AccountForm({ record, close, saved }) {
  const a = attrs(record);
  const [values, setValues] = useState({
    name: a.name || "",
    email: a.email || "",
    password: "",
    password_confirmation: "",
    municipality: a.municipality || "",
    contactNumber: a.contactNumber || "",
    status: a.status || "active",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <Modal
      title={record ? "Edit caretaker account" : "Create caretaker account"}
      close={() => !busy && close()}
    >
      <ErrorBox>{error}</ErrorBox>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (values.password !== values.password_confirmation) {
            setError("Passwords must match.");
            return;
          }
          setBusy(true);
          setError("");
          const attributes = {
            ...values,
            contactNumber: values.contactNumber || null,
          };
          delete attributes.password_confirmation;
          if (!values.password && record) delete attributes.password;
          try {
            const payload = { data: { type: "user", attributes } };
            if (record) await api.patch(`users/${record.id}`, payload);
            else await api.post("users", payload);
            saved();
          } catch (err) {
            setError(message(err));
          } finally {
            setBusy(false);
          }
        }}
      >
        <div className="form-grid">
          {[
            ["name", "Full name", "text"],
            ["email", "Email address", "email"],
            ["municipality", "Municipality", "text"],
            ["contactNumber", "Contact number", "tel"],
          ].map(([key, title, type]) => (
            <Field label={title} key={key}>
              <input
                type={type}
                required={key !== "contactNumber"}
                value={values[key]}
                maxLength={
                  key === "contactNumber"
                    ? 25
                    : key === "municipality"
                      ? 100
                      : 150
                }
                onChange={(e) =>
                  setValues({ ...values, [key]: e.target.value })
                }
              />
            </Field>
          ))}
        </div>
        <Field
          label={
            record ? "New password (leave blank to keep current)" : "Password"
          }
        >
          <input
            type="password"
            required={!record}
            minLength={8}
            maxLength={72}
            autoComplete="new-password"
            value={values.password}
            onChange={(e) => setValues({ ...values, password: e.target.value })}
          />
        </Field>
        {values.password && (
          <Field label="Confirm password">
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={values.password_confirmation}
              onChange={(e) => {
                e.target.setCustomValidity(
                  e.target.value === values.password
                    ? ""
                    : "Passwords must match.",
                );
                setValues({ ...values, password_confirmation: e.target.value });
              }}
            />
          </Field>
        )}
        <Field label="Account status">
          <select
            value={values.status}
            onChange={(e) => setValues({ ...values, status: e.target.value })}
          >
            <option>active</option>
            <option>inactive</option>
          </select>
        </Field>
        <div className="form-actions">
          <button
            type="button"
            className="button secondary"
            onClick={close}
            disabled={busy}
          >
            Cancel
          </button>
          <button className="button" disabled={busy}>
            {busy ? "Saving…" : "Save caretaker"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
export default function Accounts() {
  const auth = useAuth();
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(undefined);
  const [notice, setNotice] = useState("");
  const state = useApi(auth.owner ? `users?page=${page}` : null);
  if (!auth.owner) return <Navigate to="/" replace />;
  return (
    <>
      <PageTitle
        title="The people behind your plants."
        description="Manage caretaker accounts. Owner accounts cannot be changed here."
        action={
          <button className="button" onClick={() => setForm(null)}>
            <Plus size={18} />
            New caretaker
          </button>
        }
      />
      <Notice>{notice}</Notice>
      <section className="panel">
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
                    <th>Name</th>
                    <th>Email</th>
                    <th>Municipality</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {rows(state.data).map((r) => {
                    const a = attrs(r);
                    const ownerAccount =
                      String(r.id) === String(auth.user.id) ||
                      String(a.roleId) === String(auth.user.role_id) ||
                      a.roleName === "owner";
                    return (
                      <tr key={r.id}>
                        <td>
                          <strong>{a.name}</strong>
                        </td>
                        <td>{a.email}</td>
                        <td>{a.municipality || "—"}</td>
                        <td>
                          <Badge>{a.status}</Badge>
                        </td>
                        <td>
                          {ownerAccount ? (
                            <span className="muted">Owner account</span>
                          ) : (
                            <div className="row-actions">
                              <button
                                className="text-button"
                                onClick={() => setForm(r)}
                              >
                                Edit
                              </button>
                              <ConfirmButton
                                description="Deactivate and soft-delete this caretaker account? Existing farm history is preserved."
                                onConfirm={async () => {
                                  await api.delete(`users/${r.id}`);
                                  state.reload();
                                  setNotice("Caretaker account deleted.");
                                }}
                              />
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty title="No accounts to display" />
          ))
        )}
        <Pagination meta={state.data?.meta} page={page} setPage={setPage} />
      </section>
      {form !== undefined && (
        <AccountForm
          record={form}
          close={() => setForm(undefined)}
          saved={() => {
            setForm(undefined);
            state.reload();
            setNotice("Caretaker account saved.");
          }}
        />
      )}
    </>
  );
}
