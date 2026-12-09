import {createRoot,type Root} from 'react-dom/client';
import {flushSync} from 'react-dom';
import type {Database} from '../types';
import {dashboardMetrics} from '../analytics';
import {balanceDue} from '../services/billing';
import {Action,DataTable,Metric,Panel,money} from '../components/DashboardParts';
export function Dashboard({db,title}:{db:Database;title:string}){
 const m=dashboardMetrics(db),due=db.bills.reduce((s,b)=>s+balanceDue(b),0),max=Math.max(1,...m.days.map(d=>d.value));
 return <><div className="heading"><div><h1>{title}</h1><p>Welcome back, Admin. Your business at a glance.</p></div><Action action="nav:Create Bill" primary>+ Create Bill</Action></div>
 <div className="notice">Demo workspace • All records remain in this browser. No cloud connection.</div>
 <div className="grid dashboard-grid"><Metric label="Today's sales" value={m.today} note="Local calendar day"/><Metric label="Monthly sales" value={m.month} note="Current month"/><Metric label="Monthly net profit" value={m.profit} note="Estimated after expenses"/><Metric label="Outstanding" value={due} note="All customer balances"/><Metric label="Inventory value" value={m.inventory} note="Includes retained discontinued stock"/><Metric label="Monthly expenses" value={m.expenses} note="Operating costs"/></div>
 <div className="split"><Panel title="Sales performance · Last 7 days"><div className="sales-chart">{m.days.map((d,i)=><div className="chart-day" key={i}><span>{money(d.value)}</span><div className="chart-track"><div className="chart-fill" style={{height:`${Math.max(0,d.value/max*100)}%`}}/></div><small>{d.label}</small></div>)}</div></Panel><Panel title="Quick actions"><div className="quick-actions"><Action action="nav:Create Bill">New bill</Action><Action action="product:new">Add product</Action><Action action="purchase">Record purchase</Action><Action action="expense">Add expense</Action></div><DataTable headers={['Product','Available']} rows={db.products.filter(p=>!p.archived&&p.stock<=5).map(p=>[p.name,<span className="low">{p.stock} {p.unit}</span>])}/></Panel></div>
 <div className="panel recent-panel"><h2>Recent sales</h2><DataTable headers={['Bill','Date','Amount','Status','Action']} rows={db.bills.slice(-5).reverse().map(b=>[b.number,new Date(b.date).toLocaleDateString('en-IN'),money(b.total-(b.refunded||0)),<span className="tag">{balanceDue(b)===0?'Paid':b.paid>0?'Partial':'Unpaid'}</span>,<Action action={'bill:'+b.id}>View</Action>])}/></div></>;
}
let root:Root|null=null;
// The legacy controller owns #content except when the dashboard is mounted.
export function mountDashboard(host:HTMLElement,db:Database,title:string){if(!root){host.replaceChildren();root=createRoot(host);}flushSync(()=>root!.render(<Dashboard db={db} title={title}/>));}
export function unmountDashboard(){if(root){root.unmount();root=null;}}
