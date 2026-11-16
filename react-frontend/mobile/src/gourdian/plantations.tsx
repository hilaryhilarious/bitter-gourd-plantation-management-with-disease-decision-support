import React,{createContext,useContext,useEffect,useState} from 'react';
import {referencePages,rid,Row,errorMessage} from './api';
import {useSession} from './session';
type Context={items:Row[];selected:string;choose:(id:string)=>void;loading:boolean;error:string;reload:()=>void;revision:number;changed:()=>void};
const Plantations=createContext<Context|null>(null);
export function usePlantations(){const v=useContext(Plantations);if(!v)throw new Error('Missing plantations');return v;}
export function PlantationProvider({children}:{children:React.ReactNode}){
  const {session}=useSession();const userId=session?.user.id;const [items,setItems]=useState<Row[]>([]);const [selected,choose]=useState('');const [loading,setLoading]=useState(!!userId);const [error,setError]=useState('');const [revision,setRevision]=useState(0);const [reloadCount,setReload]=useState(0);
  useEffect(()=>{
    const c=new AbortController();
    if(!userId)return;
    referencePages('plantations',c.signal).then(rows=>{if(!c.signal.aborted){setItems(rows);choose(old=>rows.some(r=>rid(r)===old)?old:rid(rows[0]));}}).catch(e=>{if(!c.signal.aborted)setError(errorMessage(e));}).finally(()=>{if(!c.signal.aborted)setLoading(false);});
    return()=>c.abort();
  },[userId,reloadCount]);
  return <Plantations.Provider value={{items,selected,choose,loading,error,reload:()=>{setLoading(true);setError('');setReload(v=>v+1);},revision,changed:()=>setRevision(v=>v+1)}}>{children}</Plantations.Provider>;
}
