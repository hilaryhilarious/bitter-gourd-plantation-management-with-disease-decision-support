import { Link } from "react-router-dom";
import { attrs } from "../services/api";
import { Badge, DateText, Empty } from "./UI";

const number = (value) => value == null ? "—" : Number(value).toLocaleString(undefined, { maximumFractionDigits: 3 });
const ratio = (part, total) => part == null || !Number(total) ? "—" : `${(Number(part) / Number(total) * 100).toFixed(1)}%`;

export default function DashboardAnalytics({ summary, owner = false }) {
  if (!summary) return null;
  const p = summary.plantations || {};
  const c = summary.classifications || {};
  const a = summary.activities || {};
  const o = summary.observations || {};
  const h = summary.harvests || {};
  const recent = summary.recentClassifications || [];
  const plantationTotal = p.total ?? ([p.active, p.completed, p.archived].every(v => v != null) ? Number(p.active) + Number(p.completed) + Number(p.archived) : null);
  const activityTotal = [a.planned, a.completed, a.cancelled].every(v => v != null) ? Number(a.planned) + Number(a.completed) + Number(a.cancelled) : null;
  const sections = [
    { title: "Plantation status report", columns: ["Status", "Plantations", "Share"], rows: [
      ["Active", number(p.active), ratio(p.active, plantationTotal)],
      ["Completed", number(p.completed), ratio(p.completed, plantationTotal)],
      ["Archived", number(p.archived), ratio(p.archived, plantationTotal)],
      ["Total", number(plantationTotal), plantationTotal > 0 ? "100%" : "—"],
    ] },
    { title: "Activity completion report", columns: ["Status", "Activities", "Share"], rows: [
      ["Planned", number(a.planned), ratio(a.planned, activityTotal)],
      ["Completed", number(a.completed), ratio(a.completed, activityTotal)],
      ["Cancelled", number(a.cancelled), ratio(a.cancelled, activityTotal)],
      ["Overdue (included in planned)", number(a.overdue), ratio(a.overdue, a.planned) + (Number(a.planned) ? " of planned" : "")],
    ] },
    { title: "Classification review report", columns: ["Review status", "Analyses", "Share"], rows: [
      ["Pending review", number(c.pendingReview ?? c.pending), ratio(c.pendingReview ?? c.pending, c.total)],
      ["Reviewed", number(c.reviewed), ratio(c.reviewed, c.total)],
      ["Total saved analyses", number(c.total), c.total > 0 ? "100%" : "—"],
    ] },
    { title: "Observation and harvest report", columns: ["Measure", "Value", "Meaning"], rows: [
      ["Manual observations", number(o.totalRecords), "Recorded pest and plant-health observations"],
      ["High-severity observations", number(o.highSeverityRecords), `${ratio(o.highSeverityRecords, o.totalRecords)} of observations`],
      ["Harvest entries", number(h.totalRecords), "Saved harvest records"],
      ["Recorded harvest", h.totalQuantityKg == null ? "—" : `${number(h.totalQuantityKg)} kg`, "Measured quantity, entered by users"],
      ["Average per harvest entry", h.totalQuantityKg == null || !Number(h.totalRecords) ? "—" : `${number(Number(h.totalQuantityKg) / Number(h.totalRecords))} kg`, "Recorded quantity divided by harvest entries"],
    ] },
  ];
  function exportReport() {
    const lines = [["GourDian AI analytics report"], ["Generated", new Date().toISOString()], ["Scope", owner ? "All accessible plantations" : "Assigned plantations"], ["Period", "All saved records returned by the dashboard API"]];
    sections.forEach(s => lines.push([], [s.title], s.columns, ...s.rows));
    const csv = '\uFEFF' + lines.map(row => row.map(value => `"${String(value ?? "").replaceAll('"', '""')}"`).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = `gourdian-analytics-${new Date().toISOString().slice(0,10)}.csv`; anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <section className="dashboard-analytics">
    <div className="analytics-report-heading">
      <div><h2>Analytics reports</h2><p className="muted">All saved records · {owner ? "All accessible plantations" : "Your assigned plantations"} · Excludes deleted records</p></div>
      <div className="row-actions report-actions"><button className="button secondary" onClick={exportReport}>Export CSV</button><button className="button secondary" onClick={() => window.print()}>Print report</button></div>
    </div>
    <div className="analytics-grid">{sections.map(s => <section className="panel monitoring-panel" key={s.title}>
      <h2>{s.title}</h2><div className="table-wrap"><table><caption className="sr-only">{s.title}</caption><thead><tr>{s.columns.map(col => <th scope="col" key={col}>{col}</th>)}</tr></thead><tbody>{s.rows.map(row => <tr key={row[0]}>{row.map((value, i) => i === 0 ? <th scope="row" key={i}>{value}</th> : <td key={i}>{value}</td>)}</tr>)}</tbody></table></div>
    </section>)}</div>
    <section className="panel monitoring-panel"><h2>Recent classification audit</h2><p className="muted">Latest {recent.length} analyses returned by the API. This sample does not represent overall disease prevalence or model accuracy.</p>
      {recent.length ? <div className="table-wrap"><table><thead><tr><th scope="col">Date</th><th scope="col">Prediction</th><th scope="col">Confidence</th><th scope="col">Guidance eligibility</th><th scope="col">Review</th><th scope="col">Record</th></tr></thead><tbody>{recent.map(record => {
        const v = attrs(record); const plantation = record.relationships?.plantation?.data?.id;
        const withheld = v.diseaseGuidanceWithheld ?? v.belowThreshold;
        return <tr key={record.id}><td><DateText value={v.classifiedAt} /></td><td>{v.displayName || v.modelLabel || "—"}</td><td>{v.confidenceScore == null ? "—" : `${(Number(v.confidenceScore) * 100).toFixed(1)}%`}</td><td>{withheld == null ? "Unavailable" : withheld ? "Withheld" : "Meets confidence threshold"}</td><td><Badge>{v.reviewStatus}</Badge></td><td>{plantation ? <Link className="text-button" to={`/classifications?plantation=${encodeURIComponent(plantation)}&record=${encodeURIComponent(record.id)}`}>View analysis</Link> : "—"}</td></tr>;
      })}</tbody></table></div> : <Empty title="No classification records available" />}
    </section>
    <p className="analytics-footnote muted">Percentages describe saved records, not the number of infected plants. No time trends or yield forecasts are inferred. A dash means no value or no denominator is available.</p>
  </section>;
}
