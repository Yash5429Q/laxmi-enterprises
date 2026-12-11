import {stockLoss} from "./services/stockOperations";
import type { Database, Bill } from "./types";
function dayKey(d:Date):string {return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
const revenue=(b:Bill)=>b.total-(b.refunded||0);
const sum=(bills:Bill[])=>bills.reduce((s,b)=>s+revenue(b),0);
export function dashboardMetrics(db:Database,now=new Date()) {
 const key=dayKey(now),month=key.slice(0,7);
 const monthly=db.bills.filter(b=>dayKey(new Date(b.date)).startsWith(month));
 const expenses=db.expenses.filter(e=>dayKey(new Date(e.date)).startsWith(month)).reduce((s,e)=>s+e.amount,0);
 const cost=monthly.reduce((s,b)=>s+b.items.reduce((a,i)=>a+(i.costTotal??i.cost*i.qty*i.factor),0)-(b.returnCost||0),0);
 const days=Array.from({length:7},(_,i)=>{const d=new Date(now);d.setDate(d.getDate()-6+i);return {label:d.toLocaleDateString('en-IN',{weekday:'short'}),value:sum(db.bills.filter(b=>dayKey(new Date(b.date))===dayKey(d)))}});
 return {today:sum(db.bills.filter(b=>dayKey(new Date(b.date))===key)),month:sum(monthly),profit:sum(monthly)-cost-expenses-stockLoss(db,month),expenses,inventory:db.products.reduce((s,p)=>s+(p.batches?p.batches.reduce((v,b)=>v+b.qty*b.cost,0):p.stock*p.cost),0),days};
}
