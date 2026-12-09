import {cloud} from './cloud';
const clientId=import.meta.env.VITE_GOOGLE_CLIENT_ID;
const scope='https://www.googleapis.com/auth/drive.file';
let connected=false,auto=false,epoch=0,scriptPromise,serial=Promise.resolve();
export const driveConfigured=Boolean(clientId&&clientId.endsWith('.apps.googleusercontent.com'));
export const driveSession=()=>epoch;
export const driveConnected=()=>connected;
export const driveAuto=()=>connected&&auto;
export function forgetDrive(){epoch++;connected=false;auto=false;}
async function request(action,params={},expected=epoch){if(!cloud||expected!==epoch)throw Error('Drive session changed.');const {data:{session}}=await cloud.auth.getSession();if(!session||expected!==epoch)throw Error('Sign in again.');const r=await fetch(import.meta.env.VITE_SUPABASE_URL.replace(/\/$/,'')+'/functions/v1/laxmi-drive',{method:'POST',headers:{Authorization:'Bearer '+session.access_token,apikey:import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,'Content-Type':'application/json'},body:JSON.stringify({action,...params})});const j=await r.json();if(expected!==epoch)throw Error('Drive session changed.');if(!r.ok||j.error)throw Error(j.error||j.message||'Drive request failed (HTTP '+r.status+').');return j;}
export async function refreshDrive(){const j=await request('status');connected=j.connected;auto=j.auto;return j;}
export async function setDriveAuto(v){const j=await request('auto',{enabled:Boolean(v)});auto=j.auto;}
export async function disconnectDrive(){await request('disconnect');forgetDrive();}
export function loadGoogle(){if(!driveConfigured)return Promise.reject(Error('Set VITE_GOOGLE_CLIENT_ID and rebuild first.'));if(window.google?.accounts?.oauth2)return Promise.resolve();if(!scriptPromise)scriptPromise=new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.async=true;s.onload=resolve;s.onerror=()=>{scriptPromise=null;s.remove();reject(Error('Google authorization library could not load.'))};document.head.append(s)});return scriptPromise;}
export function connectDrive(){const e=epoch;if(!window.google?.accounts?.oauth2)return Promise.reject(Error('Google authorization is still loading.'));return new Promise((resolve,reject)=>{const client=window.google.accounts.oauth2.initCodeClient({client_id:clientId,scope,ux_mode:'popup',select_account:true,callback:async r=>{try{if(r.error||!r.code)throw Error(r.error||'Google authorization interrupted.');await request('connect',{code:r.code},e);await refreshDrive();resolve()}catch(err){reject(err)}},error_callback:r=>reject(Error(r.type||'Google authorization interrupted'))});client.requestCode()});}
async function base64(blob){const bytes=new Uint8Array(await blob.arrayBuffer());let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s);}
export function uploadDrive({blob,billId,connection=epoch,automatic=false}){const job=serial.catch(()=>{}).then(async()=>billId?request('upload',{billId,pdf:await base64(blob),automatic},connection):request('backup',{manual:true},connection));serial=job;return job;}
export function dailyDriveBackup(){return request('backup',{automatic:true});}
