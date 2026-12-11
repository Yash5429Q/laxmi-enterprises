import {consumeBill} from './dealer';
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
export function applyPending(db,p){const d=structuredClone(db);for(const b of p.bills){if(d.bills.some(x=>x.id===b.id||x.number===b.number))throw Error('Duplicate pending bill. Review before retrying.');if(b.customer&&!d.customers.some(c=>c.id===b.customer))throw Error('Pending customer unavailable.');const t=calculateTotals(b.items,b.discount,b.pricingVersion===2),paid=validateCheckout(b.items,{customer:b.customer,method:b.method,paid:b.paid,discount:b.discount},d.products,t.total);if((b.pricingVersion===2&&t.roundOff!==b.roundOff)||t.total!==b.total||t.discount!==b.discount||t.subtotal!==b.subtotal||paid!==b.paid)throw Error('Pending bill totals changed.');const saved=structuredClone(b);consumeBill(d,saved,true);d.bills.push(saved)}return d}

// Only invoked after an explicit user review. Existing IDs are never reissued.
export function reviewPending(row,entry){
 if(!row.data||!entry?.bills?.length)throw Error('No pending bills to review.');
 if(pendingDecision(row,entry)==='already-saved')return {entry:null,data:row.data,summary:[]};
 const existing=new Set(row.data.bills.map(b=>b.id));
 if(entry.bills.some(b=>existing.has(b.id)))throw Error('Some pending bills already exist in cloud. Export and reconcile individually; no changes made.');
 const numbers=new Set(row.data.bills.map(b=>b.number));let n=row.data.bills.length+1;
 const bills=entry.bills.map(b=>{for(const i of b.items){const product=row.data.products.find(p=>p.id===i.id);if(!product||product.archived||(product.realPrice??product.price)!==(i.realPrice??i.price)||(!i.allocations&&product.cost!==i.cost)||product.unit!==i.unit||product.pack!==i.pack||(product.company||'')!==(i.company||''))throw Error('Product company, price, cost or unit changed: '+i.name+'. Review manually.');}let number;do{number=`LE-${new Date(b.date).getFullYear()}-${String(n++).padStart(4,'0')}`}while(numbers.has(number));numbers.add(number);return {...structuredClone(b),number}});
 const next={revision:row.revision,bills};const data=applyPending(row.data,next);
 const summary=bills.map((b,i)=>`${entry.bills[i].number} → ${b.number}: ₹${b.total.toFixed(2)} | ${b.items.map(x=>x.name+' × '+x.qty+(x.factor>1?' pack of '+x.factor:'')).join(', ')}`);
 return {entry:next,data,summary};
}
