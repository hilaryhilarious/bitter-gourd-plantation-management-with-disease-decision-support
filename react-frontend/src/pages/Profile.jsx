import { useState } from "react";
import { LanguageSelect, useLanguage } from "../context/LanguageContext";
import { useAuth } from "../context/AuthContext";
import { useApi } from "../hooks/useApi";
import { attrs } from "../services/api";
import { DateText, Empty, ErrorBox, Loading, PageTitle } from "../components/UI";

const sessionActions = {
  login: ["Sign in", "Pag-log in"],
  logout: ["Sign out", "Pag-log out"],
  register: ["Registration", "Pagrehistro"],
  refresh: ["Session refresh", "Pag-renew ng sesyon"],
};
const changeActions = {
  store: ["Created", "Ginawa"],
  update: ["Updated", "In-update"],
  replace: ["Replaced", "Pinalitan"],
  destroy: ["Deleted", "Tinanggal"],
  restore: ["Restored", "Ibinalik"],
  review: ["Reviewed", "Sinuri"],
};

function AuditHistory() {
  const { t } = useLanguage();
  const [view, setView] = useState({ category: "sessions", page: 1 });
  const state = useApi(`audit-events?category=${view.category}&page=${view.page}`);
  const results = state.data;
  function label(event) {
    if (event.category === "sessions") {
      const name = sessionActions[event.action];
      return name ? t(...name) : event.action;
    }
    const verb = changeActions[event.action.split(".").at(-1)];
    return verb ? t(...verb) : event.method;
  }

  return (
    <section className="gp-details gd-account-audit" aria-labelledby="audit-heading">
      <header>
        <h2 id="audit-heading">{t("Activity logs", "Mga tala ng aktibidad")}</h2>
        <p className="gp-muted">{t("Review sign-in activity and changes made in GourDian.", "Tingnan ang mga pag-log in at pagbabagong ginawa sa GourDian.")}</p>
      </header>
      <div className="row-actions">
        {[
          ["sessions", t("Session logs", "Mga tala ng sesyon")],
          ["changes", t("Audit trail", "Mga tala ng pagbabago")],
        ].map(([category, title]) => (
          <button type="button" key={category} aria-pressed={view.category === category}
            className={view.category === category ? "button" : "button secondary"}
            onClick={() => setView({ category, page: 1 })}>{title}</button>
        ))}
      </div>
      <ErrorBox retry={state.reload}>{state.error}</ErrorBox>
      {state.loading && <Loading label={t("Loading activity logs…", "Kinukuha ang mga tala…")} />}
      {!!results?.data?.length && (
        <>
          <div className="table-wrap">
            <table>
              <thead><tr>
                <th scope="col">{t("Date and time", "Petsa at oras")}</th>
                <th scope="col">{t("Event", "Pangyayari")}</th>
                <th scope="col">{t("Account ID", "ID ng account")}</th>
                <th scope="col">{t("Outcome", "Kinalabasan")}</th>
              </tr></thead>
              <tbody>{results.data.map(event => (
                <tr key={event.id}>
                  <td><DateText value={event.occurred_at} time /></td>
                  <td>
                    <strong>{label(event)}</strong>
                    {event.category === "changes" && <small className="gd-audit-resource">{event.action}
                      {event.resource_ids && ` · ${Object.entries(event.resource_ids).map(([key,id]) => `${key} #${id}`).join(", ")}`}
                    </small>}
                  </td>
                  <td>{event.actor_id == null ? "—" : `#${event.actor_id}`}</td>
                  <td>{event.http_status < 300 ? t("Succeeded", "Matagumpay") : t("Failed", "Nabigo")} <small>({event.http_status})</small></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
          <div className="row-actions gd-audit-pages">
            <button type="button" className="button secondary" disabled={view.page <= 1} onClick={() => setView(value => ({ ...value, page: value.page - 1 }))}>{t("Previous", "Nakaraan")}</button>
            <span>{t("Page", "Pahina")} {results.current_page} / {results.last_page}</span>
            <button type="button" className="button secondary" disabled={view.page >= results.last_page} onClick={() => setView(value => ({ ...value, page: value.page + 1 }))}>{t("Next", "Susunod")}</button>
          </div>
        </>
      )}
      {results && !results.data?.length && <Empty title={t("No events recorded yet", "Wala pang nakatalang pangyayari")} />}
    </section>
  );
}

export default function Profile() {
  const { user, owner } = useAuth();
  const { t } = useLanguage();
  const account = attrs(user);
  const role = owner ? t("Owner", "May-ari") : t("Caretaker", "Tagapag-alaga");
  const status = { active: t("Active", "Aktibo"), inactive: t("Inactive", "Hindi aktibo") }[account.status] || account.status;
  const fields = [
    [t("Email address", "Email address"), account.email],
    [t("Municipality", "Munisipalidad"), account.municipality],
    [t("Contact number", "Numero ng telepono"), account.contact_number || account.contactNumber],
    [t("Account status", "Katayuan ng account"), status],
  ];

  return (
    <div className="gd-account-page">
      <PageTitle title={t("Account", "Account")} description={t("Profile, language, and activity logs.", "Profile, wika, at mga tala ng aktibidad.")} />
      <div className="gd-account-panels">
        <section className="gp-details gd-account-profile">
          <header>
            <span className="gd-account-avatar" aria-hidden="true">{(account.name || "G").slice(0, 1).toUpperCase()}</span>
            <div><h2>{account.name || t("Profile", "Profile")}</h2><p className="gp-muted">{role}</p></div>
          </header>
          <dl>{fields.map(([label, value]) => (
            <div key={label}><dt>{label}</dt><dd>{value || t("Not provided", "Hindi nakatala")}</dd></div>
          ))}</dl>
        </section>
        <section className="gp-details">
          <header><h2>{t("Preferences", "Mga kagustuhan")}</h2></header>
          <LanguageSelect />
          <p className="gp-muted">{t("Your choice is saved in this browser.", "Naka-save ang iyong napiling wika sa browser na ito.")}</p>
        </section>
      </div>
      {owner && <AuditHistory />}
    </div>
  );
}
