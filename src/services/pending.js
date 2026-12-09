import {calculateTotals,validateCheckout,round} from './billing';
// Owner/project-scoped checkout queue. No access tokens or full database snapshots stored.
const keyFor=owner=>`${import.meta.env.VITE_SUPABASE_URL}:${owner}`;
const DB='laxmi-pending-v1',STORE='checkouts';
function open(){return new Promise((resolve,reject)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore(STORE);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Pending storage is blocked. Close other app tabs.'))})}
async function run(mode,fn){const db=await open();try{return await new Promise((resolve,reject)=>{const tx=db.transaction(STORE,mode),r=fn(tx.objectStore(STORE));tx.oncomplete=()=>resolve(r.result);tx.onerror=()=>reject(tx.error||r.error);tx.onabort=()=>reject(tx.error||Error('Pending storage transaction aborted'))})}finally{db.close()}}
export const readPending=owner=>run('readonly',s=>s.get(keyFor(owner)));
// All queue mutations and sync are serialized across same-origin browser tabs.
export function withPendingLock(owner,fn){if(!navigator.locks)throw Error('Offline checkout needs Web Locks support. Use Chrome or Edge on localhost or HTTPS.');return navigator.locks.request('laxmi-checkout:'+keyFor(owner),fn)}
function notify(owner){if(typeof BroadcastChannel!=='undefined'){const c=new BroadcastChannel('laxmi-checkout:'+keyFor(owner));c.postMessage('changed');c.close()}}
export async function putPending(owner,value){await run('readwrite',s=>s.put(value,keyFor(owner)));notify(owner)}
export async function removePending(owner){await run('readwrite',s=>s.delete(keyFor(owner)));notify(owner)}
export function watchPending(owner,fn){if(typeof BroadcastChannel==='undefined')return()=>{};const c=new BroadcastChannel('laxmi-checkout:'+keyFor(owner));c.onmessage=()=>fn();return()=>c.close()}
export function pendingDecision(row,p){const ids=new Set(row.data?.bills?.map(b=>b.id)||[]);const found=p.bills.filter(b=>ids.has(b.id)).length;if(found===p.bills.length)return 'already-saved';if(found>0)return 'conflict';return row.revision===p.revision?'commit':'conflict'}
// Apply the entire queue to a fresh matching revision, checking stock across all bills.
export function applyPending(db,p){const d=structuredClone(db);for(const b of p.bills){if(d.bills.some(x=>x.id===b.id||x.number===b.number))throw Error('Duplicate pending bill. Review before retrying.');if(b.customer&&!d.customers.some(c=>c.id===b.customer))throw Error('Pending customer unavailable.');const t=calculateTotals(b.items,b.discount),paid=validateCheckout(b.items,{customer:b.customer,method:b.method,paid:b.paid,discount:b.discount},d.products,t.total);if(t.total!==b.total||t.discount!==b.discount||t.subtotal!==b.subtotal||paid!==b.paid)throw Error('Pending bill totals changed.');for(const i of b.items){const product=d.products.find(x=>x.id===i.id);if(i.cost!==product.cost)throw Error('Pending purchase cost changed.');product.stock=round(product.stock-i.qty*i.factor)}d.bills.push(structuredClone(b))}return d}
