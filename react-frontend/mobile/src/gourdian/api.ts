import {create} from 'axios';

// API resources differ between authentication, domain records and references.
export type Row = { id?: string | number; attributes?: Record<string, any>; relationships?: Record<string, any>; [key: string]: any };
export const attr = (row?: Row | null): Record<string, any> => row?.attributes || row || {};
export const rid = (row?: Row | null) => String(row?.id ?? row?.plantation_id ?? row?.observation_type_id ?? row?.activity_type_id ?? row?.variety_id ?? '');
export const rowLabel = (row?: Row | null) => { const a=attr(row);return String(a.plantationName || a.observationName || a.activityName || a.varietyName || a.name || a.observation_name || a.activity_name || a.variety_name || 'Unnamed record'); };
export const list = (payload: any): Row[] => Array.isArray(payload?.data) ? payload.data : Array.isArray(payload) ? payload : [];
export function errorMessage(error: any): string {
  if (!api.defaults.baseURL) return 'Set EXPO_PUBLIC_API_URL in mobile/.env, then restart Expo.';
  if (!error.response) return 'Cannot reach the server. Check Wi-Fi and the Laravel API address.';
  const p=error.response.data;
  if (Array.isArray(p?.errors)) return p.errors.map((v:any)=>typeof v==='string'?v:v.detail||v.message||'Request failed.').join(' ');
  if(p?.errors && typeof p.errors==='object')return Object.values(p.errors).flat().join(' ');
  return p?.message || `Request failed (${error.response.status}).`;
}
export const api = create({baseURL:process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/,''),timeout:25000,headers:{Accept:'application/json'}});
if (__DEV__) {
  console.log("Mobile API URL:", api.defaults.baseURL);

  api.interceptors.response.use(
    response => response,
    error => {
      console.log("Mobile API error:", {
        baseURL: error.config?.baseURL,
        path: error.config?.url,
        code: error.code,
        message: error.message,
        status: error.response?.status,
      });

      return Promise.reject(error);
    },
  );
}
let token: string | null = null;
let unauthorized: () => void = () => {};
export function configureSession(value: string | null, handler?: () => void) {token=value;if(handler)unauthorized=handler;}
export const accessToken = () => token;
api.interceptors.request.use(config=>{
  if(!api.defaults.baseURL)throw new Error('Missing mobile API address.');
  if(token)config.headers.Authorization=`Bearer ${token}`;
  return config;
});
api.interceptors.response.use(r=>r,error=>{
  if(error.response?.status===401 && !String(error.config?.url).includes('auth/login') && !String(error.config?.url).includes('auth/register'))unauthorized();
  return Promise.reject(error);
});
export async function referencePages(path: string, signal?: AbortSignal): Promise<Row[]> {
  const rows: Row[]=[];
  for(let page=1;page<=100;page++) {
    const {data}=await api.get(path,{params:{page},signal});rows.push(...list(data));
    if(!data.meta || page>=Number(data.meta.last_page||1))return rows;
  }
  throw new Error('Too many reference pages. Ask the owner to narrow the available records.');
}
export function sqlDate(value: string): string | null {
  if(!value.trim())return null;
  // UI accepts local YYYY-MM-DD HH:mm and sends UTC, matching the web client.
  const d=new Date(value.trim().replace(' ','T'));
  if(!/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}$/.test(value)||Number.isNaN(d.getTime()))throw new Error('Use YYYY-MM-DD HH:mm for date and time.');
  return d.toISOString().slice(0,19).replace('T',' ');
}
export function localNow() { const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`; }
export function displayDate(value?: string) {if(!value)return 'Not recorded';const d=new Date(value.length===10?`${value}T00:00:00`:value.replace(' ','T'));return Number.isNaN(d.getTime())?value:d.toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});}
