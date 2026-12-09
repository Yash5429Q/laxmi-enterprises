import {useState,useEffect} from 'react';
import {Dashboard} from './pages/Dashboard';
import Billing from './pages/Billing';
import BusinessPages from './pages/BusinessPages';
import {BusinessDialog} from './components/BusinessDialog';
import {Invoice,InvoiceDialog} from './components/Invoice';
import {loadDatabase,saveDatabase} from './services/storage';
import {activeProducts,setProductArchived} from './services/products';
import {calculateTotals,validateCheckout,balanceDue,round} from './services/billing';
import {money} from './components/DashboardParts';
const groups=[['OVERVIEW',[['▦','Dashboard','डैशबोर्ड']]],['SALES',[['＋','Create Bill','नया बिल'],['◷','Sales History','बिक्री इतिहास'],['↶','Sales Returns','बिक्री वापसी'],['♙','Customers','ग्राहक']]],['STOCK & PURCHASES',[['◇','Products','उत्पाद'],['▣','Inventory','स्टॉक'],['↓','Purchases','खरीद'],['♧','Suppliers','आपूर्तिकर्ता']]],['FINANCE',[['₹','Expenses','खर्च'],['▥','Reports','रिपोर्ट']]],['SYSTEM',[['☁','Backup & Google Drive','बैकअप'],['⚙','Settings','सेटिंग्स']]]];
const blank=()=>({customer:'',discount:0,method:'Cash',paid:''});
const uid=()=>crypto.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2);
const csvcell=v=>'"'+String(v??'').replace(/^[=+\-@\t\r]/,"'$&").replace(/"/g,'""')+'"';
function download(name,body,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([body],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
export default function Workspace(){
 const [db,setDb]=useState(()=>{const d=loadDatabase();saveDatabase(d);return d}),[page,setPage]=useState('Dashboard'),[open,setOpen]=useState(false),[online,setOnline]=useState(navigator.onLine),[search,setSearch]=useState(''),[category,setCategory]=useState('All'),[layout,setLayout]=useState('pos'),[cart,setCart]=useState([]),[draft,setDraft]=useState(blank),[dialog,setDialog]=useState(null),[template,setTemplate]=useState(db.settings.template),[paper,setPaper]=useState(db.settings.paper);
 const tr=p=>db.settings.language==='hi'?(groups.flatMap(g=>g[1]).find(x=>x[1]===p)?.[2]||p):p;
 const update=fn=>{const d=structuredClone(db);fn(d);saveDatabase(d);setDb(d);return d};
 const close=()=>setDialog(null);const go=p=>{setPage(p);setSearch('');setCategory('All');setOpen(false);close()};
 const clear=()=>{setCart([]);setDraft(blank())};
 const add=id=>{const p=activeProducts(db.products).find(p=>p.id===id);if(!p)throw Error('Product is unavailable.');setCart(old=>{const idx=old.findIndex(i=>i.id===id&&i.factor===1);return idx<0?[...old,{...p,qty:1,rate:p.price,factor:1}]:old.map((i,j)=>j===idx?{...i,qty:i.qty+1}:i)})};
 const showBill=b=>{setTemplate(db.settings.template);setPaper(db.settings.paper);setDialog({kind:'invoice',b})};
 const buildBill=preview=>{const c=calculateTotals(cart,draft.discount),paid=validateCheckout(cart,draft,db.products,c.total),date=new Date().toISOString();return {...c,id:preview?null:uid(),number:preview?'DRAFT':`LE-${new Date().getFullYear()}-${String(db.bills.length+1).padStart(4,'0')}`,date,customer:draft.customer,method:draft.method,paid,items:structuredClone(cart),payments:paid?[{date,amount:paid}]:[]}};
 useEffect(()=>{document.body.classList.toggle('dark',db.settings.theme==='dark')},[db.settings.theme]);
 useEffect(()=>{const fn=()=>setOnline(navigator.onLine);window.addEventListener('online',fn);window.addEventListener('offline',fn);return()=>{window.removeEventListener('online',fn);window.removeEventListener('offline',fn)}},[]);
 useEffect(()=>{const fn=e=>{if(e.key==='Escape'){close();setOpen(false);return}if(page!=='Create Bill'||dialog)return;const targets={F2:'#filter',F4:'[data-draft="customer"]',F6:'[data-draft="discount"]'};if(targets[e.key]){e.preventDefault();document.querySelector(targets[e.key])?.focus()}};window.addEventListener('keydown',fn);return()=>window.removeEventListener('keydown',fn)},[page,dialog]);
 async function restore(file){try{const d=JSON.parse(await file.text());if(!['products','bills','customers','suppliers','purchases','returns','expenses'].every(k=>Array.isArray(d[k]))||!d.settings)throw Error('Invalid backup');if(confirm('Replace current local demo records?')){saveDatabase(d);setDb(d);clear();close()}}catch(e){alert(e.message)}}
 function dispatch(a){const [kind,id]=a.split(':');try{switch(kind){
 case 'nav':go(id);break;case 'layout':setLayout(id);break;case 'category':setCategory(['All',...new Set(activeProducts(db.products).map(p=>p.category).filter(Boolean))][Number(id)]||'All');break;case 'add':add(id);break;case 'remove':setCart(old=>old.filter((_,j)=>j!==Number(id)));break;case 'clear':clear();break;
 case 'preview':showBill(buildBill(true));break;case 'savebill':{const b=buildBill(false);update(d=>{for(const i of b.items){const p=d.products.find(p=>p.id===i.id);p.stock=round(p.stock-i.qty*i.factor)}d.bills.push(b)});clear();showBill(b);break;}
 case 'bill':showBill(db.bills.find(b=>b.id===id));break;case 'close':close();break;
 case 'print':{const st=document.createElement('style');st.textContent=`@page{size:${paper==='A4'?'A4':paper==='58 mm'?'58mm 200mm':'80mm 200mm'};margin:4mm}`;document.head.append(st);try{window.print()}finally{st.remove()}break;}
 case 'share':{const b=dialog.b,text=`${db.settings.name}\n${b.number}\n${b.items.map(i=>`${i.name} × ${i.qty}: ${money(i.qty*i.rate)}`).join('\n')}\nTotal: ${money(b.total)}\nDue: ${money(balanceDue(b))}`;window.open('https://wa.me/?text='+encodeURIComponent(text),'_blank','noopener');break;}
 case 'archive':{const p=db.products.find(p=>p.id===id);if(p&&!p.archived&&confirm(`Remove ${p.name} from active inventory and billing? Remaining stock (${p.stock} ${p.unit}) and old records will be retained. You can restore it later.`)){update(d=>{d.products=setProductArchived(d.products,id,true)});setCart(old=>old.filter(i=>i.id!==id));setCategory('All')}break;}
 case 'restoreproduct':update(d=>{d.products=setProductArchived(d.products,id,false)});break;
 case 'purchase':if(!activeProducts(db.products).length)throw Error('Add or restore a product before recording purchases.');setDialog({kind,id});break;
 case 'product':case 'stock':case 'person':case 'ledger':case 'expense':case 'payment':case 'return':setDialog({kind,id});break;
 case 'backup':download('laxmi-backup.json',JSON.stringify(db,null,2),'application/json');break;
 case 'csv':download('laxmi-sales.csv','\ufeff'+[['Bill','Date','Total','Paid','Returns','Due'],...db.bills.map(b=>[b.number,b.date,b.total,b.paid,b.refunded||0,balanceDue(b)])].map(r=>r.map(csvcell).join(',')).join('\r\n'),'text/csv;charset=utf-8');break;
 }}catch(e){alert(e.message)}}
 const routeClick=e=>{const button=e.target.closest('[data-action]');if(button)dispatch(button.dataset.action)};
 return <><aside id="sidebar" className={open?'open':''} onClick={routeClick}><div className="brand"><img src="./icon.svg" alt="Lotus emblem"/><div>शुभ लाभ<br/><strong>LAXMI</strong><small>ENTERPRISES</small></div></div><nav id="nav">{groups.map(([g,items])=><div key={g}><h5>{g}</h5>{items.map(([ico,n])=><button key={n} className={page===n?'active':''} data-action={'nav:'+n}>{ico} &nbsp; {tr(n)}</button>)}</div>)}</nav><div className="sidefoot">v0.2.5 · Local demo</div></aside><main onClick={routeClick}><header><button id="menu" aria-label="Menu" onClick={()=>setOpen(x=>!x)}>☰</button><span id="crumb">{tr(page)}</span><span className="spacer"/><span id="connection">{online?'● Online · Local demo':'● Offline · Local demo'}</span><button id="lang" onClick={()=>update(d=>{d.settings.language=d.settings.language==='en'?'hi':'en'})}>{db.settings.language==='en'?'हिन्दी':'English'}</button><button id="theme" aria-label="Toggle theme" onClick={()=>update(d=>{d.settings.theme=d.settings.theme==='dark'?'light':'dark'})}>◐</button><span className="admin">Admin</span></header><section id="content">{page==='Dashboard'?<Dashboard db={db} title={tr(page)}/>:page==='Create Bill'?<Billing {...{db,cart,setCart,draft,setDraft,layout,search,setSearch,category,add}} title={tr(page)}/>:<BusinessPages key={page} {...{page,db,search,setSearch,update,restore}} title={tr(page)}/>}</section></main><div id="modal" hidden={!dialog} onClick={routeClick}>{dialog&&<div className="panel" role="dialog" aria-modal="true"><div className="heading"><h2>{dialog.kind==='invoice'?'Invoice preview':'Manage record'}</h2><button data-action="close">Close</button></div>{dialog.kind==='invoice'?<InvoiceDialog b={dialog.b} {...{db,template,paper,setTemplate,setPaper}}/>:<BusinessDialog key={dialog.kind+':'+dialog.id} {...{kind:dialog.kind,id:dialog.id,db,update,close}}/>}</div>}</div><div id="printarea">{dialog?.kind==='invoice'&&<Invoice b={dialog.b} {...{db,template,paper}}/>}</div></>;
}
