import { useLanguage } from "../context/LanguageContext";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { allPages, attrs, label, message, recordId } from "../services/api";
import { Badge, Empty, ErrorBox, Loading, PageTitle, Pagination } from "../components/UI";
import { Icon } from "../components/Icons";
export default function CaretakersPlantations() {
    const { t } = useLanguage();
  const statusLabel = (value) => ({active:t("Active","Aktibo"), completed:t("Completed","Tapos na"), archived:t("Archived","Naka-archive")})[value] || value;
  const {user}=useAuth();
  const [state,setState]=useState({loading:true,users:[],plantations:[],varieties:[],errors:[]});
  const [search,setSearch]=useState("");const [status,setStatus]=useState("");const [page,setPage]=useState(1);
  useEffect(()=>{
    const c=new AbortController();
    Promise.allSettled(["users","plantations","crop-varieties"].map(path=>allPages(path,{signal:c.signal}))).then(results=>{
      if(c.signal.aborted)return;
      setState({loading:false,users:results[0].value||[],plantations:results[1].value||[],varieties:results[2].value||[],errors:results.flatMap((r,i)=>r.status==="rejected"?[{index:i, message:message(r.reason)}]:[]),usersFailed:results[0].status==="rejected",plantationsFailed:results[1].status==="rejected"});
    });return()=>c.abort();
  },[]);
  const caretakers=state.users.filter(r=>String(attrs(r).roleId ?? attrs(r).role_id)!==String(user.role_id ?? user.attributes?.roleId)&&recordId(r)!==String(user.id));
  const users=Object.fromEntries(state.users.map(r=>[recordId(r),attrs(r)]));
  const varieties=Object.fromEntries(state.varieties.map(r=>[recordId(r),label(r)]));
  const records=state.plantations.map(r=>{
    const v=attrs(r);const cid=String(r.relationships?.caretaker?.data?.id||"");
    return {r,id:recordId(r),name:v.plantationName,status:v.status,area:v.areaSqm,caretaker:users[cid]?.name||t("Account details unavailable", "Hindi makuha ang detalye ng account"),municipality:users[cid]?.municipality,variety:varieties[String(r.relationships?.variety?.data?.id)]||t("Variety unavailable", "Walang nakatalang barayti")};
  }).filter(r=>(!status||r.status===status)&&[r.name,r.caretaker,r.variety,r.municipality].join(" ").toLowerCase().includes(search.toLowerCase()));
  const perPage=6;const shown=records.slice((page-1)*perPage,page*perPage);
  return <><PageTitle title={t("Caretakers & plantations", "Mga tagapag-alaga at taniman")} description={t("Manage plantation assignments and caretaker accounts", "Pamahalaan ang mga taniman at account ng mga tagapag-alaga")} action={<div className="row-actions"><Link className="button secondary" to="/accounts"><Icon name="users" size={16}/>{t("Manage caretakers", "Pamahalaan ang mga tagapag-alaga")}</Link><Link className="button" to="/plantations"><Icon name="leaf" size={16}/>{t("Manage plantations", "Pamahalaan ang mga taniman")}</Link></div>}/>
    {state.errors.map(error=><ErrorBox key={error.index}>{[t("Caretaker accounts","Mga account ng tagapag-alaga"),t("Plantations","Mga taniman"),t("Crop varieties","Mga barayti ng pananim")][error.index]}: {error.message}</ErrorBox>)}
    {state.loading?<Loading/>:<>
      <div className="assignment-summary"><span><strong>{state.plantationsFailed?"—":state.plantations.length}</strong> plantations</span><span><strong>{state.usersFailed?"—":caretakers.length}</strong> caretaker accounts</span><span>{t("Assignments managed by the owner", "Ang may-ari ang namamahala sa pagtatalaga")}</span></div>
      <div className="assignment-layout"><section><div className="monitoring-toolbar"><input aria-label={t("Search plantations and caretakers", "Maghanap ng taniman o tagapag-alaga")} placeholder={t("Search plantation, caretaker or variety…", "Maghanap ng taniman, tagapag-alaga o barayti…")} value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}}/><select aria-label={t("Plantation status", "Katayuan ng taniman")} value={status} onChange={e=>{setStatus(e.target.value);setPage(1);}}><option value="">{t("All statuses", "Lahat ng katayuan")}</option>{["active","completed","archived"].map(s=><option key={s} value={s}>{statusLabel(s)}</option>)}</select></div>
      <div className="assignment-cards">{shown.map(r=><article className="panel assignment-card" key={r.id}><div className="assignment-card-heading"><span className="kpi-icon"><Icon name="marker" size={23}/></span><div><h2>{r.name}</h2><span>{r.municipality||t("Municipality not recorded", "Walang nakatalang munisipalidad")}</span></div><Badge>{statusLabel(r.status)}</Badge></div><dl><div><dt>{t("Caretaker", "Tagapag-alaga")}</dt><dd>{r.caretaker}</dd></div><div><dt>{t("Variety", "Barayti")}</dt><dd>{r.variety}</dd></div><div><dt>{t("Area", "Lawak")}</dt><dd>{r.area==null?"—":`${Number(r.area).toLocaleString()} m²`}</dd></div></dl><div className="assignment-card-actions"><Link className="text-button" to={`/plantations/${r.id}`}>{t("Plantation details", "Detalye ng taniman")}</Link><Link className="button secondary small" to={`/records?plantation=${r.id}`}>{t("View records", "Tingnan ang mga tala")} <Icon name="arrow-small-right" size={15}/></Link></div></article>)}</div>
      {!shown.length&&!state.plantationsFailed&&<Empty title={t("No matching plantations", "Walang katugmang taniman")}>{t("Adjust the search or add a plantation from Manage plantations.", "Baguhin ang hinahanap o magdagdag ng taniman.")}</Empty>}
      <Pagination page={page} setPage={setPage} meta={{last_page:Math.max(1,Math.ceil(records.length/perPage)),from:records.length?(page-1)*perPage+1:0,to:Math.min(page*perPage,records.length),total:records.length}}/>
      </section><aside className="panel owner-panel assignment-aside"><h2>{t("Caretaker assignments", "Mga nakatalagang taniman")}</h2><p className="muted">{t("Current plantation assignments", "Kasalukuyang tala ng mga itinalagang taniman")}</p>{caretakers.map(r=>{const v=attrs(r);const count=state.plantations.filter(p=>String(p.relationships?.caretaker?.data?.id)===recordId(r)).length;return <div className="assignment-person" key={recordId(r)}><span className="person-initial">{v.name?.slice(0,1)||"C"}</span><div><strong>{v.name}</strong><p>{state.plantationsFailed?t("Assignments unavailable", "Hindi makuha ang mga nakatalagang taniman"):`${count} ${t(count === 1 ? "assigned plantation" : "assigned plantations", "nakatalagang taniman")}`}</p><small>{v.municipality||t("Municipality not recorded", "Walang nakatalang munisipalidad")}</small></div></div>;})}{!caretakers.length&&!state.usersFailed&&<p className="muted">{t("No caretaker accounts available.", "Walang account ng tagapag-alaga.")}</p>}<Link className="text-button" to="/accounts">{t("Manage accounts", "Pamahalaan ang mga account")} <Icon name="arrow-small-right" size={14}/></Link></aside></div>
    </>}
  </>;
}
