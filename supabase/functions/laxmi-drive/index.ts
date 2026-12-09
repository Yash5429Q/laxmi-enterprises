import {createClient} from 'npm:@supabase/supabase-js@2.49.4';
const env=(n:string)=>Deno.env.get(n)||'';
const scope='https://www.googleapis.com/auth/drive.file';
const base='https://www.googleapis.com/drive/v3/files';
const encoder=new TextEncoder();
const b64=(b:Uint8Array)=>btoa(Array.from(b,x=>String.fromCharCode(x)).join(''));
const un64=(s:string)=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
async function key(){const raw=un64(env('DRIVE_TOKEN_KEY'));if(raw.length!==32)throw Error('Backend encryption key is missing or invalid.');return crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt']);}
async function seal(value:string,owner:string){const iv=crypto.getRandomValues(new Uint8Array(12));const out=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:encoder.encode(owner)},await key(),encoder.encode(value));return b64(iv)+'.'+b64(new Uint8Array(out));}
async function unseal(value:string,owner:string){const [iv,cipher]=value.split('.');return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:un64(iv),additionalData:encoder.encode(owner)},await key(),un64(cipher)));}
async function googleToken(params:Record<string,string>){const r=await fetch('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({...params,client_id:env('GOOGLE_CLIENT_ID'),client_secret:env('GOOGLE_CLIENT_SECRET')})});const j=await r.json();if(!r.ok)throw Error(j.error==='invalid_grant'?'Google authorization expired or was revoked. Reconnect Drive.':'Google authorization failed. Check OAuth configuration.');return j;}
const quote=(s:string)=>s.replace(/\\/g,'\\\\').replace(/'/g,"\\'");
Deno.serve(async req=>{
 const origin=req.headers.get('origin')||'';const allowed=env('DRIVE_ALLOWED_ORIGINS').split(',').map(x=>x.trim());
 const headers={'Access-Control-Allow-Origin':allowed.includes(origin)?origin:'null','Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info','Access-Control-Allow-Methods':'POST, OPTIONS','Vary':'Origin','Content-Type':'application/json','Cache-Control':'no-store'};
 const reply=(x:unknown,status=200)=>new Response(JSON.stringify(x),{status,headers});
 if(!allowed.includes(origin)||!origin)return reply({error:'Origin not allowed'},403);
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(req.method!=='POST')return reply({error:'Method not allowed'},405);
 try{
 const auth=req.headers.get('authorization')||'';if(!auth.startsWith('Bearer '))return reply({error:'Authentication required'},401);
 const client=createClient(env('SUPABASE_URL'),env('SUPABASE_SERVICE_ROLE_KEY'),{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error:authError}=await client.auth.getUser(auth.slice(7));if(authError||!user)return reply({error:'Authentication required'},401);
 const owner=user.id;
 const {data:workspace,error:we}=await client.from('laxmi_workspaces').select('data').eq('owner_id',owner).single();if(we||!workspace?.data)return reply({error:'Workspace unavailable'},403);
 const text=await req.text();if(text.length>7500000)return reply({error:'Request too large'},413);const input=JSON.parse(text);
 const {data:conn,error:ce}=await client.from('laxmi_drive_connection').select('*').eq('owner_id',owner).maybeSingle();if(ce)throw Error('Drive migration missing or inaccessible.');
 const checked=(r:{error:unknown})=>{if(r.error)throw Error('Drive database operation failed.');};
 if(input.action==='connect'){
  if(typeof input.code!=='string'||input.code.length>4096)throw Error('Invalid authorization code.');
  const t=await googleToken({code:input.code,grant_type:'authorization_code',redirect_uri:origin});
  if(!t.refresh_token||!String(t.scope||'').split(' ').includes(scope))throw Error('No offline Drive permission received. Revoke the previous Google app grant and reconnect.');
  // New connection identity isolates file IDs from a previously authorized Google account.
  checked(await client.from('laxmi_drive_connection').upsert({owner_id:owner,encrypted_token:await seal(t.refresh_token,owner),auto_upload:true,connection_id:crypto.randomUUID()}));return reply({connected:true,auto:true});
 }
 if(input.action==='status'){
  if(!conn)return reply({connected:false,auto:false,uploaded:[]});
  const ids:string[]=[];for(let offset=0;;offset+=500){const {data,error}=await client.from('laxmi_drive_files').select('marker').eq('owner_id',owner).eq('connection_id',conn.connection_id).eq('uploaded',true).like('marker','bill:%').order('marker').range(offset,offset+499);if(error)throw Error('Could not read upload status.');ids.push(...data.map(x=>x.marker.slice(5)));if(data.length<500)break;}
  return reply({connected:true,auto:conn.auto_upload,uploaded:ids});
 }
 if(!conn)throw Error('Connect Google Drive first.');
 if(input.action==='auto'){checked(await client.from('laxmi_drive_connection').update({auto_upload:input.enabled===true}).eq('owner_id',owner).eq('connection_id',conn.connection_id));return reply({auto:input.enabled===true});}
 if(input.action==='backup'&&input.manual!==true){if(!conn.auto_upload)throw Error('Automatic uploads are disabled.');const {data,error}=await client.from('laxmi_drive_files').select('file_id').eq('owner_id',owner).eq('connection_id',conn.connection_id).eq('marker','backup:'+new Date().toISOString().slice(0,10)).eq('uploaded',true).maybeSingle();if(error)throw Error('Could not check backup status.');if(data)return reply({id:data.file_id,existing:true});}
 const refresh=await unseal(conn.encrypted_token,owner);
 if(input.action==='disconnect'){
  const r=await fetch('https://oauth2.googleapis.com/revoke',{method:'POST',body:new URLSearchParams({token:refresh})});if(!r.ok&&r.status!==400)throw Error('Google revocation failed. Try again.');
  checked(await client.from('laxmi_drive_connection').delete().eq('owner_id',owner).eq('connection_id',conn.connection_id));return reply({connected:false});
 }
 if(input.action!=='upload'&&input.action!=='backup')throw Error('Unknown action.');
 const bill=input.action==='upload'?workspace.data.bills.find((b:{id:string})=>b.id===input.billId):null;
 if(input.action==='upload'&&!bill)throw Error('Only confirmed cloud bills can be uploaded.');
 if(input.automatic===true&&!conn.auto_upload)throw Error('Automatic uploads are disabled.');
 const t=await googleToken({refresh_token:refresh,grant_type:'refresh_token'});
 async function api(url:string,opts:RequestInit={},acceptConflict=false){const h=new Headers(opts.headers);h.set('Authorization','Bearer '+t.access_token);const r=await fetch(url,{...opts,headers:h});if(acceptConflict&&r.status===409)return null;if(!r.ok)throw Error('Google Drive request failed (HTTP '+r.status+').');return await r.json();}
 async function find(k:string,v:string){const q=`trashed = false and appProperties has { key='${quote(k)}' and value='${quote(v)}' }`;return (await api(base+'?'+new URLSearchParams({q,fields:'files(id,mimeType)',pageSize:'100'}))).files||[];}
 async function reserve(marker:string,existing?:string){const id=existing||(await api(base+'/generateIds?count=1&space=drive')).ids[0];checked(await client.from('laxmi_drive_files').upsert({owner_id:owner,connection_id:conn.connection_id,marker,file_id:id,uploaded:Boolean(existing)},{onConflict:'owner_id,connection_id,marker',ignoreDuplicates:true}));const {data,error}=await client.from('laxmi_drive_files').select('file_id,uploaded').eq('owner_id',owner).eq('connection_id',conn.connection_id).eq('marker',marker).single();if(error)throw Error('Could not reserve Drive file ID.');return data;}
 async function mark(marker:string){checked(await client.from('laxmi_drive_files').update({uploaded:true}).eq('owner_id',owner).eq('connection_id',conn.connection_id).eq('marker',marker));}
 async function folder(marker:string,name:string,parent?:string){const found=(await find('laxmiFolder',owner+':'+marker)).find((f:{mimeType:string})=>f.mimeType==='application/vnd.google-apps.folder')||(marker==='root'?(await find('laxmiWorkspace',owner)).find((f:{mimeType:string})=>f.mimeType==='application/vnd.google-apps.folder'):null);const row=await reserve('folder:'+marker,found?.id);if(!row.uploaded){await api(base+'?fields=id',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:row.file_id,name,mimeType:'application/vnd.google-apps.folder',...(parent?{parents:[parent]}:{}),appProperties:{laxmiFolder:owner+':'+marker}})},true);await mark('folder:'+marker);}return row.file_id;}
 const root=await folder('root','LAXMI ENTERPRISES');let parent:string,name:string,mime:string,blob:Blob,marker:string;
 if(bill){marker='bill:'+bill.id;const old=(await find('laxmiBill',owner+':'+bill.id)).find((f:{mimeType:string})=>f.mimeType==='application/pdf');const row=await reserve(marker,old?.id);if(row.uploaded)return reply({id:row.file_id,existing:true});if(typeof input.pdf!=='string'||input.pdf.length>6500000)throw Error('Invalid or oversized PDF.');const bytes=un64(input.pdf);if(new TextDecoder().decode(bytes.slice(0,5))!=='%PDF-')throw Error('Invalid PDF.');blob=new Blob([bytes],{type:'application/pdf'});mime=blob.type;name=String(bill.number).replace(/[^\w.-]/g,'_')+'.pdf';const date=new Date(bill.date);const year=String(date.getUTCFullYear()),month=String(date.getUTCMonth()+1).padStart(2,'0');const inv=await folder('invoices','Invoices',root);const yf=await folder('year:'+year,year,inv);parent=await folder('month:'+year+'-'+month,month,yf);
 }else{marker='backup:'+new Date().toISOString().slice(0,10);if(input.manual===true)marker+=':'+crypto.randomUUID();mime='application/json';blob=new Blob([JSON.stringify(workspace.data,null,2)],{type:mime});name='laxmi-backup-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json';parent=await folder('backups','Business Backups',root);}
 const row=await reserve(marker);if(row.uploaded)return reply({id:row.file_id,existing:true});
 const metadata={id:row.file_id,name,mimeType:mime,parents:[parent],appProperties:bill?{laxmiBill:owner+':'+bill.id}:{laxmiBackup:marker}};
 const boundary='laxmi_'+crypto.randomUUID();const body=new Blob([`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n--${boundary}\r\nContent-Type: ${mime}\r\n\r\n`,blob,`\r\n--${boundary}--\r\n`]);
 await api('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id',{method:'POST',headers:{'Content-Type':'multipart/related; boundary='+boundary},body},true);await mark(marker);return reply({id:row.file_id,existing:false});
 }catch(e){return reply({error:e instanceof Error?e.message:'Drive request failed'},400);}
});
