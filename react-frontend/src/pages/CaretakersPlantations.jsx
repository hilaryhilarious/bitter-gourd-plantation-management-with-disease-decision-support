import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { allPages, attrs, label, message, recordId } from "../services/api";
import { Badge, Empty, ErrorBox, Loading, PageTitle, Pagination } from "../components/UI";
import { Icon } from "../components/Icons";
export default function CaretakersPlantations() {
  const {user}=useAuth();
  const [state,setState]=useState({loading:true,users:[],plantations:[],varieties:[],errors:[]});
  const [search,setSearch]=useState("");const [status,setStatus]=useState("");const [page,setPage]=useState(1);
  useEffect(()=>{
    const c=new AbortController();
    Promise.allSettled(["users","plantations","crop-varieties"].map(path=>allPages(path,{signal:c.signal}))).then(results=>{
      if(c.signal.aborted)return;
      const names=["Caretaker accounts","Plantations","Crop varieties"];
      setState({loading:false,users:results[0].value||[],plantations:results[1].value||[],varieties:results[2].value||[],errors:results.flatMap((r,i)=>r.status==="rejected"?[`${names[i]}: ${message(r.reason)}`]:[]),usersFailed:results[0].status==="rejected",plantationsFailed:results[1].status==="rejected"});
    });return()=>c.abort();
  },[]);
  const caretakers=state.users.filter(r=>String(attrs(r).roleId ?? attrs(r).role_id)!==String(user.role_id ?? user.attributes?.roleId)&&recordId(r)!==String(user.id));
  const users=Object.fromEntries(state.users.map(r=>[recordId(r),attrs(r)]));
  const varieties=Object.fromEntries(state.varieties.map(r=>[recordId(r),label(r)]));
  const records=state.plantations.map(r=>{
    const v=attrs(r);const cid=String(r.relationships?.caretaker?.data?.id||"");
    return {r,id:recordId(r),name:v.plantationName,status:v.status,area:v.areaSqm,caretaker:users[cid]?.name||"Account details unavailable",municipality:users[cid]?.municipality,variety:varieties[String(r.relationships?.variety?.data?.id)]||"Variety unavailable"};
  }).filter(r=>(!status||r.status===status)&&[r.name,r.caretaker,r.variety,r.municipality].join(" ").toLowerCase().includes(search.toLowerCase()));
  const perPage=6;const shown=records.slice((page-1)*perPage,page*perPage);
  return <><PageTitle title="Caretakers & plantations" description="Manage plantation assignments and caretaker accounts" action={<div className="row-actions"><Link className="button secondary" to="/accounts"><Icon name="users" size={16}/>Manage caretakers</Link><Link className="button" to="/plantations"><Icon name="leaf" size={16}/>Manage plantations</Link></div>}/>
    {state.errors.map(error=><ErrorBox key={error}>{error}</ErrorBox>)}
    {state.loading?<Loading/>:<>
      <div className="assignment-summary"><span><strong>{state.plantationsFailed?"—":state.plantations.length}</strong> plantations</span><span><strong>{state.usersFailed?"—":caretakers.length}</strong> caretaker accounts</span><span>Assignments managed by the owner</span></div>
      <div className="assignment-layout"><section><div className="monitoring-toolbar"><input aria-label="Search plantations and caretakers" placeholder="Search plantation, caretaker or variety…" value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}}/><select aria-label="Plantation status" value={status} onChange={e=>{setStatus(e.target.value);setPage(1);}}><option value="">All statuses</option>{["active","completed","archived"].map(s=><option key={s}>{s}</option>)}</select></div>
      <div className="assignment-cards">{shown.map(r=><article className="panel assignment-card" key={r.id}><div className="assignment-card-heading"><span className="kpi-icon"><Icon name="marker" size={23}/></span><div><h2>{r.name}</h2><span>{r.municipality||"Municipality not recorded"}</span></div><Badge>{r.status}</Badge></div><dl><div><dt>Caretaker</dt><dd>{r.caretaker}</dd></div><div><dt>Variety</dt><dd>{r.variety}</dd></div><div><dt>Area</dt><dd>{r.area==null?"—":`${Number(r.area).toLocaleString()} m²`}</dd></div></dl><div className="assignment-card-actions"><Link className="text-button" to={`/plantations/${r.id}`}>Plantation details</Link><Link className="button secondary small" to={`/records?plantation=${r.id}`}>View records <Icon name="arrow-small-right" size={15}/></Link></div></article>)}</div>
      {!shown.length&&!state.plantationsFailed&&<Empty title="No matching plantations">Adjust the search or add a plantation from Manage plantations.</Empty>}
      <Pagination page={page} setPage={setPage} meta={{last_page:Math.max(1,Math.ceil(records.length/perPage)),from:records.length?(page-1)*perPage+1:0,to:Math.min(page*perPage,records.length),total:records.length}}/>
      </section><aside className="panel owner-panel assignment-aside"><h2>Caretaker assignments</h2><p className="muted">Current plantation assignments</p>{caretakers.map(r=>{const v=attrs(r);const count=state.plantations.filter(p=>String(p.relationships?.caretaker?.data?.id)===recordId(r)).length;return <div className="assignment-person" key={recordId(r)}><span className="person-initial">{v.name?.slice(0,1)||"C"}</span><div><strong>{v.name}</strong><p>{state.plantationsFailed?"Assignments unavailable":`${count} assigned plantation${count===1?"":"s"}`}</p><small>{v.municipality||"Municipality not recorded"}</small></div></div>;})}{!caretakers.length&&!state.usersFailed&&<p className="muted">No caretaker accounts available.</p>}<Link className="text-button" to="/accounts">Manage accounts <Icon name="arrow-small-right" size={14}/></Link></aside></div>
    </>}
  </>;
}
