import React, {createContext,useContext,useEffect,useRef,useState} from 'react';
import * as SecureStore from 'expo-secure-store';
import {api,configureSession,Row} from './api';

type Session={user:Row;token:string;expiresAt:number|null};
type Context={session:Session|null;loading:boolean;login:(values:Record<string,string>,register?:boolean)=>Promise<void>;logout:()=>Promise<void>};
const SessionContext=createContext<Context|null>(null);
const KEY='gourdian.caretaker.session';
export function useSession(){const value=useContext(SessionContext);if(!value)throw new Error('Missing SessionProvider');return value;}
export function SessionProvider({children}:{children:React.ReactNode}){
  const [session,setSession]=useState<Session|null>(null);const [loading,setLoading]=useState(true);const generation=useRef(0);
  async function clear(){generation.current++;configureSession(null);setSession(null);await SecureStore.deleteItemAsync(KEY);}
  useEffect(()=>{
    let live=true;
    configureSession(null,()=>{void clear().catch(()=>{});});
    (async()=>{try{
      const saved=await SecureStore.getItemAsync(KEY);if(!saved)return;
      const value=JSON.parse(saved) as Session;if(!value.token)throw new Error('Invalid session');
      configureSession(value.token);
      const {data}=await api.get('auth/me');const user=data.data ?? data;
      if(user.role?.role_name!=='caretaker')throw new Error('Caretaker account required');
      if(live)setSession({...value,user});
    }catch{if(live)await clear();}finally{if(live)setLoading(false);}})();
    return()=>{live=false;};
  },[]);
  useEffect(()=>{
    if(!session?.expiresAt)return;
    const stamp=generation.current;
    const timer=setTimeout(async()=>{try{
      const {data}=await api.post('auth/refresh');const payload=data.data ?? data;
      if(stamp!==generation.current||!payload.access_token)return;
      const next={...session,token:payload.access_token,expiresAt:Number(payload.expires_in)>0?Date.now()+Number(payload.expires_in)*1000:null};
      configureSession(next.token);await SecureStore.setItemAsync(KEY,JSON.stringify(next));setSession(next);
    }catch{if(stamp===generation.current)void clear();}},Math.max(1000,session.expiresAt-Date.now()-60000));
    return()=>clearTimeout(timer);
  },[session]);
  async function login(values:Record<string,string>,register=false){
    const {data}=await api.post(register?'auth/register':'auth/login',values);const payload=data.data ?? data;
    if(!payload.access_token)throw new Error('The server did not return an access token.');
    configureSession(payload.access_token);
    try{
      const response=await api.get('auth/me');const user=response.data.data ?? response.data;
      if(user.role?.role_name!=='caretaker')throw new Error('This app is for caretaker accounts. Owners use the web portal.');
      const next={user,token:payload.access_token,expiresAt:Number(payload.expires_in)>0?Date.now()+Number(payload.expires_in)*1000:null};
      generation.current++;await SecureStore.setItemAsync(KEY,JSON.stringify(next));setSession(next);
    }catch(error){await clear();throw error;}
  }
  async function logout(){try{await api.post('auth/logout',undefined,{timeout:8000});}finally{await clear();}}
  return <SessionContext.Provider value={{session,loading,login,logout}}>{children}</SessionContext.Provider>;
}
