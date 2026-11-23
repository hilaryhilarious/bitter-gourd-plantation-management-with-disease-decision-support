import "../farm-compact.css";
import { Link, useSearchParams } from "react-router-dom";
import useOwnerAnalytics from "../hooks/useOwnerAnalytics";
import { csvText, id, a } from "../services/analytics.mjs";
import { DateText } from "../components/UI";
import { useLanguage } from "../context/LanguageContext";
import { Icon } from "../components/Icons";

const fmt = value => Number(value).toLocaleString(undefined, { maximumFractionDigits: 3 });
const classColors = { "Healthy Leaf": "#096344", "Downy Mildew": "#df572b", "Fusarium Wilt": "#edac33", "Mosaic Virus": "#8258b8" };
const statusColors = { planned: "#83b96b", completed: "#16734e", cancelled: "#ead7b8" };
function boundary(period) {
  if (period === "all") return { from: "", to: "" };
  const now = new Date(), start = new Date(now);
  if (period === "month") start.setDate(1);
  else start.setDate(start.getDate() - (period === "90" ? 89 : 29));
  const local = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
  return { from: local(start), to: local(now) };
}
function EmptyChart() {
  const { t } = useLanguage();
  return <div className="gd-chart-empty"><Icon name="chart-histogram" size={28}/><strong>{t("No records to chart", "Walang tala para sa tsart")}</strong><p>{t("No saved records in the selected period.", "Walang naka-save na tala sa napiling panahon.")}</p></div>;
}
export default function OwnerDashboard() {
  const { language, t } = useLanguage();
  const statusName = name => ({planned: t("Planned", "Nakaplano"), completed: t("Completed", "Tapos na"), cancelled: t("Cancelled", "Kinansela")})[name] || name;
  const recordName = kind => ({classifications: t("Leaf analysis", "Pagsusuri ng dahon"), observations: t("Observation", "Obserbasyon"), activities: t("Activity", "Gawain"), harvests: t("Harvest", "Ani")})[kind];
  const [params, setParams] = useSearchParams();
  const period = ["month","30","90","all"].includes(params.get("period")) ? params.get("period") : "month";
  const plantation = params.get("plantation") || "";
  const range = boundary(period);
  const state = useOwnerAnalytics({ ...range, plantation });
  const r = state.data;
  const total = Number(r?.classificationCount || 0);
  const activities = Number(r?.activityCount || 0);
  const dist = r ? [...r.dist].sort((x,y) => (["Healthy Leaf","Downy Mildew","Fusarium Wilt","Mosaic Virus"].indexOf(x.name) < 0 ? 99 : ["Healthy Leaf","Downy Mildew","Fusarium Wilt","Mosaic Virus"].indexOf(x.name)) - (["Healthy Leaf","Downy Mildew","Fusarium Wilt","Mosaic Virus"].indexOf(y.name) < 0 ? 99 : ["Healthy Leaf","Downy Mildew","Fusarium Wilt","Mosaic Virus"].indexOf(y.name))) : [];
  const downy = Number(dist.find(row => row.name === "Downy Mildew")?.value || 0);
  let cursor = 0;
  const gradient = dist.map(row => {const start=cursor;cursor += total ? Number(row.value)/total*100 : 0;return `${classColors[row.name] || "#9baaa1"} ${start}% ${cursor}%`;}).join(",");
  const max = Math.max(1,...(r?.series.map(row => Number(row.value)) || []));
  const ceiling = max <= 5 ? Math.ceil(max) : Math.ceil(max / (10 ** Math.floor(Math.log10(max)))) * (10 ** Math.floor(Math.log10(max)));
  const change = (key,value) => setParams(previous => {const next=new URLSearchParams(previous);value?next.set(key,value):next.delete(key);return next;},{replace:true});
  const linkFor = kind => `/${kind}${plantation ? `?plantation=${encodeURIComponent(plantation)}` : ""}`;
  function exportReport() {
    if (!r) return;
    const rows = [["GourDian AI owner analytics"],["Generated",new Date().toISOString()],["Period",period === "all" ? "All saved records" : `${range.from} to ${range.to}`],["Plantation",plantation ? r.names[plantation] : "All accessible plantations"],[],["Measure","Value"],["Active plantations (current)",r.active],["Saved analyses",r.classificationCount],["Harvest kg",r.kg],["Activities completed %",r.completion ?? "No denominator"],["Pending reviews",r.pendingCount],["High-severity observations",r.highCount],["Overdue activities",r.overdueCount],[],["Classification","Count"],...r.dist.map(v=>[v.name,v.value]),[],["Harvest month","Kg"],...r.series.map(v=>[v.month,v.value]),[],["Activity status","Count"],...r.statuses.map(v=>[v.name,v.value]),[],["Latest four field records"],["Date","Plantation","Type","Detail"],...r.recent.map(v=>[v.date,r.names[v.r._plantation],v.type,v.detail])];
    const url=URL.createObjectURL(new Blob([csvText(rows)],{type:"text/csv;charset=utf-8;"}));
    const anchor=document.createElement("a");anchor.href=url;anchor.download=`gourdian-owner-report-${new Date().toISOString().slice(0,10)}.csv`;document.body.appendChild(anchor);anchor.click();anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  return <section className="gd-dashboard" aria-busy={state.loading}>
    <div className="gd-dashboard-heading"><div><h1>{t("Farm analytics", "Mga ulat ng bukid")}</h1><p>{t("Plantation health and farm operations", "Kalusugan ng taniman at mga gawain sa bukid")}</p></div>
      <div className="gd-dashboard-controls">
        <label className="gd-select"><span className="gd-sr-only">{t("Plantation", "Taniman")}</span><select value={plantation} disabled={state.loading} onChange={e=>change("plantation",e.target.value)}><option value="">{t("All plantations", "Lahat ng taniman")}</option>{plantation && !r?.plantations.some(p=>id(p)===plantation) && <option value={plantation}>{t("Plantation", "Taniman")} {plantation}</option>}{r?.plantations.map(p=><option key={id(p)} value={id(p)}>{a(p).plantationName}</option>)}</select></label>
        <label className="gd-select"><Icon name="calendar" size={17}/><span className="gd-sr-only">{t("Reporting period", "Saklaw ng ulat")}</span><select value={period} onChange={e=>change("period",e.target.value)}><option value="month">{t("This month", "Ngayong buwan")}</option><option value="30">{t("Last 30 days", "Nakaraang 30 araw")}</option><option value="90">{t("Last 90 days", "Nakaraang 90 araw")}</option><option value="all">{t("All records", "Lahat ng tala")}</option></select></label>
        <button className="gd-button gd-outline" onClick={state.reload} disabled={state.loading}><Icon name="refresh" size={16}/>{t("Refresh", "I-update")}</button>
        <button className="gd-button gd-primary" onClick={exportReport} disabled={!r || state.loading}><Icon name="download" size={16}/>{t("Export report", "I-download ang ulat")}</button>
      </div>
    </div>
    {state.error && <div className="gd-error" role="alert"><span>{state.error}</span><button className="gd-button gd-outline" onClick={state.reload}>{t("Try again", "Subukan ulit")}</button></div>}
    {state.loading && <div className="gd-loading" role="status"><span className="gd-loading-dot"/>{t("Loading farm analytics...", "Kinukuha ang mga ulat…")}</div>}
    {r && !state.loading && <>
      {downy > 0 && <div className="fc-alert" role="status"><Icon name="exclamation" size={21}/><div><strong>{downy} {t("of", "sa")} {total} {t("saved leaf analyses were classified as Downy Mildew", "na pagsusuri ang nahulang may Downy Mildew")}</strong><small>{t("Selected reporting period. Review confidence and matching guidance before acting.", "Suriin ang kumpiyansa at basahin ang kaukulang gabay bago kumilos.")}</small></div><Link to={linkFor("classifications")}>{t("Review analyses", "Tingnan ang mga pagsusuri")}</Link></div>}
      <div className="gd-kpis">{[
        [t("Active plantations", "Mga aktibong taniman"),fmt(r.active),"seedling",t("Current plantation status", "Kasalukuyang katayuan ng taniman")],
        [t("Leaf analyses", "Mga pagsusuri ng dahon"),fmt(r.classificationCount),"leaf",t("Saved predictions in period", "Mga naka-save na hula sa napiling panahon")],
        [t("Recorded harvest", "Naitalang ani"),`${fmt(r.kg)} kg`,"box",t("Measured harvest entries", "Mga naitalang sukat ng ani")],
        [t("Activities completed", "Mga natapos na gawain"),r.completion == null ? "—" : `${Number(r.completion).toFixed(1)}%`,"check-circle",`${r.statuses.find(v=>v.name === "completed")?.value || 0} of ${activities} ${t("scheduled activities", "nakaiskedyul na gawain")}`],
      ].map(([label,value,icon,note],index)=><article className={`gd-kpi gd-kpi-${index}`} key={label}><span className="gd-kpi-icon"><Icon name={icon} size={29}/></span><div><h2>{label}</h2><strong>{value}</strong><small>{note}</small></div></article>)}</div>
      <div className="gd-main-charts">
        <article className="gd-card fc-harvest"><header className="gd-card-heading"><h2>{t("Recorded harvest", "Naitalang ani")}</h2><span className="gd-chip">{t("Monthly · kg", "Buwanan · kg")}</span></header>
          {!r.series.length ? <div className="fc-no-harvest"><Icon name="box" size={24}/><div><strong>{t("No harvest recorded in this period", "Walang naitalang ani sa panahong ito")}</strong><p>{t("Saved harvest quantities will appear here.", "Dito makikita ang mga naitalang dami ng ani.")}</p></div><Link className="gd-button gd-primary" to={linkFor("harvests")}>{t("Add harvest record", "Magdagdag ng tala ng ani")}</Link></div> : <div className="gd-harvest" role="img" aria-label={r.series.map(v=>`${v.month}: ${fmt(v.value)} kilograms`).join("; ")}>
            <span className="gd-axis-title">{t("Harvest (kg)", "Ani (kg)")}</span><div className="gd-yaxis">{[1,.75,.5,.25,0].map(n=><span key={n}>{fmt(ceiling*n)}</span>)}</div>
            <div className="gd-plot"><div className="gd-gridlines">{[0,1,2,3,4].map(n=><span key={n}/>)}</div><div className="gd-bars">{r.series.map(row=><div className="gd-column" key={row.month}><div className="gd-bar-track"><div className="gd-bar" style={{height:`${Number(row.value)/ceiling*100}%`}} title={`${row.month}: ${fmt(row.value)} kg`}><span>{fmt(row.value)}</span></div></div><small>{new Date(`${row.month}-01T00:00:00`).toLocaleDateString(language === "fil" ? "fil-PH" : undefined,{month:"short",year:"2-digit"})}</small></div>)}</div></div>
          </div>}
          <Link className="gd-record-link" to={linkFor("harvests")}>{t("View harvest records", "Tingnan ang mga tala ng ani")} <Icon name="arrow-small-right" size={15}/></Link>
        </article>
        <article className="gd-card fc-classifications"><header className="gd-card-heading"><h2>{t("Leaf classification results", "Mga resulta ng pagsusuri ng dahon")}</h2></header>
          {!total ? <EmptyChart/> : <div className="gd-classification"><div className="gd-donut" style={{background:`conic-gradient(${gradient})`}} role="img" aria-label={dist.map(v=>`${v.name}: ${v.value}`).join("; ")}><div><strong>{total}</strong><span>{t("Analyses", "Mga pagsusuri")}</span></div></div><ul className="gd-legend">{dist.map(row=><li key={row.name}><i style={{background:classColors[row.name] || "#9baaa1"}}/><span>{row.name}</span><strong>{(Number(row.value)/total*100).toFixed(0)}% <small>({row.value})</small></strong></li>)}</ul></div>}
          <p className="gd-caption">{t("Submitted images, not the number of infected plants.", "Bilang ito ng mga larawang isinumite para sa pagsusuri.")}</p>
        </article>
      </div>
      <div className="gd-secondary-charts">
        <article className="gd-card fc-activities"><header className="gd-card-heading"><h2>{t("Farm activity progress", "Progreso ng mga gawain sa bukid")}</h2><Link className="gd-record-link" to={linkFor("activities")}>{t("View activities", "Tingnan ang mga gawain")}</Link></header>
          {!activities ? <EmptyChart/> : <><div className="gd-progress" role="img" aria-label={r.statuses.map(v=>`${v.name}: ${v.value}`).join("; ")}>{r.statuses.filter(v=>Number(v.value)>0).map(row=>{const pct=Number(row.value)/activities*100;return <span key={row.name} title={`${row.name}: ${row.value}`} style={{width:`${pct}%`,backgroundColor:statusColors[row.name] || "#9baaa1",color:row.name === "completed" ? "#fff" : "#153c29"}}>{pct>=15 ? `${pct.toFixed(0)}%` : ""}</span>;})}</div><div className="gd-status-legend">{r.statuses.map(row=><span key={row.name}><i style={{background:statusColors[row.name] || "#9baaa1"}}/>{statusName(row.name)}: <strong>{row.value}</strong></span>)}</div><p className="gd-caption">{t("Scheduled within the selected period. Overdue is included in planned.", "Mga gawain sa napiling panahon. Kasama sa nakaplano ang mga lampas na sa takdang araw.")}</p></>}
        </article>
        <article className="gd-card fc-attention"><header className="gd-card-heading"><h2>{t("Needs attention", "Dapat asikasuhin")}</h2></header><ul className="gd-attention">{[
          ["classifications",r.pendingCount,t("pending reviews", "resultang naghihintay ng pagsusuri"),"check-circle"],
          ["observations",r.highCount,t("high-severity observations", "malulubhang obserbasyon"),"exclamation"],
          ["activities",r.overdueCount,t("overdue activities", "gawaing lampas na sa takdang araw"),"calendar"],
        ].map(([kind,count,label,icon],index)=><li key={kind}><span className={`gd-attention-icon gd-attention-${index}`}><Icon name={icon} size={18}/></span><span><strong>{count}</strong> {label}</span><Link to={linkFor(kind)} aria-label={`View ${label}`}>{t("View", "Tingnan")} <Icon name="arrow-small-right" size={16}/></Link></li>)}</ul></article>
      </div>
      <article className="gd-card gd-recent"><header className="gd-card-heading"><h2>{t("Recent field records", "Mga pinakabagong tala sa bukid")}</h2><Link className="gd-record-link" to={linkFor("records")}>{t("All records", "Lahat ng tala")} <Icon name="arrow-small-right" size={15}/></Link></header>
        {!r.recent.length ? <div className="gd-recent-empty">{t("No field records in the selected scope and reporting period.", "Walang tala para sa napiling taniman at panahon.")}</div> : <div className="gd-table-wrap"><table className="gd-table"><thead><tr><th>{t("Date", "Petsa")}</th><th>{t("Plantation", "Taniman")}</th><th>{t("Record type", "Uri ng tala")}</th><th>{t("Detail", "Detalye")}</th><th>{t("Action", "Aksyon")}</th></tr></thead><tbody>{r.recent.slice(0,4).map(row=>{const q=new URLSearchParams({plantation:row.r._plantation});if(row.kind === "classifications")q.set("record",id(row.r));return <tr key={`${row.kind}-${id(row.r)}`}><td><DateText value={row.date}/></td><td>{r.names[row.r._plantation] || `Plantation ${row.r._plantation}`}</td><td><span className="gd-record-type"><Icon name={{classifications:"leaf",harvests:"box",activities:"check-circle",observations:"document"}[row.kind]} size={17}/>{recordName(row.kind) || row.type}</span></td><td>{row.detail}</td><td><Link to={`/${row.kind}?${q.toString()}`}>{t("View", "Tingnan")} <Icon name="arrow-small-right" size={15}/></Link></td></tr>;})}</tbody></table></div>}
      </article>
      <p className="gd-dashboard-note">{t("Confidence is not diagnostic accuracy. Charts use saved records. Recent records and CSV include the latest four entries.", "Galing sa mga naka-save na tala ang mga tsart. Ang apat na pinakabagong tala ang makikita sa listahan at CSV.")}<span>{state.loadedAt ? `${t("Updated", "Huling update")} ${state.loadedAt.toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})}` : ""}</span></p>
    </>}
  </section>;
}