import { Icon } from "./Icons";
import { usePlantationSearchParams } from "../context/PlantationScope";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { allPages, message } from "../services/api";
import { useApi } from "../hooks/useApi";
import { DateText, Empty, ErrorBox, Loading, Pagination } from "./UI";

export function useDebounced(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

const titles = {
  classification: "Leaf analysis",
  observation: "Manual observation",
  activity: "Activity",
  harvest: "Harvest",
};
const modules = {
  classification: "classifications",
  observation: "observations",
  activity: "activities",
  harvest: "harvests",
};

export default function MonitoringTable({
  heading = "Plantation records",
  showCaretaker = false,
}) {
  const [params, setParams, plantation] = usePlantationSearchParams();
  const search = params.get("search") || "";
  const page = Math.max(1, Number.parseInt(params.get("page"), 10) || 1);
  function updateFilters(changes) {
    setParams((previous) => {
      const next = new URLSearchParams(previous);
      Object.entries(changes).forEach(([key, value]) => {
        if (key === "plantation" || (value && !(key === "page" && String(value) === "1"))) next.set(key, String(value));
        else next.delete(key);
      });
      return next;
    }, { replace: true });
  }
  const setPage = (value) => updateFilters({ page: value });
  const debounced = useDebounced(search);
  const query = new URLSearchParams({ page: String(page), search: debounced });
  if (plantation) query.set("plantation_id", plantation);
  const state = useApi(`monitoring/records?${query}`);
  const [options, setOptions] = useState([]);
  const [optionsError, setOptionsError] = useState("");
  useEffect(() => {
    let live = true;
    allPages("plantations")
      .then((data) => {
        if (live) setOptions(data);
      })
      .catch((error) => { if (live) setOptionsError(message(error)); });
    return () => {
      live = false;
    };
  }, []);
  return (
    <section className="monitoring-section">
      <div className="panel monitoring-panel">
        <h2>{heading}</h2>
        <div className="monitoring-toolbar">
          <input
            aria-label={`Search ${heading.toLowerCase()}`}
            placeholder="Search records…"
            value={search}
            onChange={(e) => {
              updateFilters({ search: e.target.value, page: 1 });
            }}
          />
          <select
            aria-label="Filter plantation"
            value={plantation}
            onChange={(e) => {
              updateFilters({ plantation: e.target.value, page: 1 });
            }}
          >
            <option value="">All plantations</option>
            {options.map((p) => (
              <option key={p.id} value={p.id}>
                {p.attributes?.plantationName}
              </option>
            ))}
          </select>
        </div>
        <ErrorBox>{optionsError && `Plantation filters are unavailable. ${optionsError}`}</ErrorBox>
        <ErrorBox retry={state.reload}>{state.error}</ErrorBox>
        {state.loading ? (
          <Loading />
        ) : (
          !state.error &&
          (state.data?.data?.length ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    {showCaretaker && <th>Caretaker</th>}
                    <th>Plantation</th>
                    <th>Record type</th>
                    <th>{showCaretaker ? "Details" : "Result / quantity"}</th>
                    {<th>Action</th>}
                  </tr>
                </thead>
                <tbody>
                  {state.data.data.map((record) => (
                    <tr key={`${record.recordType}-${record.id}`}>
                      <td>
                        <DateText value={record.recordedAt} />
                      </td>
                      {showCaretaker && <td>{record.caretakerName || "—"}</td>}
                      <td>{record.plantationName}</td>
                      <td>{titles[record.recordType] || record.recordType}</td>
                      <td>
                        <strong>{record.detail}</strong>
                      </td>
                      {modules[record.recordType] && (
                        <td>
                          <Link
                            className="text-button"
                            to={`/${modules[record.recordType]}?plantation=${record.plantationId}${record.recordType === "classification" ? `&record=${record.id}` : ""}`}
                          >
                            View
                          </Link>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty title="No matching plantation records">
              {search || plantation
                ? "Try another search or clear the plantation filter."
                : "Saved analyses, observations, activities and harvests will appear here."}
            </Empty>
          ))
        )}
      </div>
      <Pagination meta={state.data?.meta} page={page} setPage={setPage} />
    </section>
  );
}

export function SummaryCards({ items }) {
  return (
    <div className="gd-kpis gd-module-kpis">
      {items.map(([title, value, icon], index) => (
        <article className={`gd-kpi gd-kpi-${index}`} key={title}>
          {icon && <span className="gd-kpi-icon" aria-hidden="true"><Icon name={icon} size={23} /></span>}
          <div>
            <h2>{title}</h2>
            <strong>{value ?? "—"}</strong>
          </div>
        </article>
      ))}
    </div>
  );
}
