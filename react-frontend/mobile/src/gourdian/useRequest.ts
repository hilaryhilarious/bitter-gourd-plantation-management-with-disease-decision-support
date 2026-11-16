import {useCallback,useState} from 'react';
import {useFocusEffect} from 'expo-router';
import {api,errorMessage} from './api';
export function useRequest(path:string|null,revision=0){
 const [state,setState]=useState<{data:any;loading:boolean;error:string}>({data:null,loading:!!path,error:''});const [refresh,setRefresh]=useState(0);
 useFocusEffect(useCallback(()=>{
   const c=new AbortController();
   if(!path){setState({data:null,loading:false,error:''});return;}
   setState({data:null,loading:true,error:''});
   api.get(path,{signal:c.signal}).then(r=>{if(!c.signal.aborted)setState({data:r.data,loading:false,error:''});}).catch(e=>{if(!c.signal.aborted)setState({data:null,loading:false,error:errorMessage(e)});});
   return()=>c.abort();
 // revision and refresh deliberately invalidate the request after saves or pull-to-refresh.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[path,revision,refresh]));
 return {...state,reload:()=>setRefresh(n=>n+1)};
}
