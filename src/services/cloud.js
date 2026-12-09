import {createClient} from '@supabase/supabase-js';
export const cloudRequested = import.meta.env.VITE_DATA_MODE === 'cloud';
const url=import.meta.env.VITE_SUPABASE_URL, key=import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const cloud = cloudRequested && url && key ? createClient(url,key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}}) : null;
export const emptyDatabase=()=>({products:[],bills:[],customers:[],suppliers:[],purchases:[],returns:[],expenses:[],settings:{name:'LAXMI ENTERPRISES',address:'',phone:'',theme:'light',language:'en',template:'traditional',paper:'A4'}});
export async function readWorkspace(owner){
 const {data,error}=await cloud.from('laxmi_workspaces').select('revision,data').eq('owner_id',owner).single();
 if(error)throw Error('Cloud workspace unavailable. Ask the project owner to provision your account. '+error.message);
 return data;
}
export async function commitWorkspace(revision,data){
 const {data:result,error}=await cloud.rpc('laxmi_commit',{expected_revision:revision,next_data:data});
 if(error)throw Error(error.message);
 if(!result?.length)throw Error('Another device changed the records. Refresh and review before retrying.');
 return result[0];
}
