// Validate the structure and numeric fields of a local snapshot before initial import.
const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
const str=x=>typeof x==='string';
const num=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0;
const date=x=>str(x)&&Number.isFinite(Date.parse(x));
const unique=xs=>new Set(xs.map(x=>x.id)).size===xs.length;
const fields=(x,keys,check)=>keys.every(k=>check(x[k]));
const product=p=>obj(p)&&fields(p,['id','name','category','unit','size','barcode','expiry'],str)&&p.id&&p.name.trim()&&fields(p,['cost','price','stock','pack'],num)&&Number.isInteger(p.pack)&&p.pack>=1&&(p.company===undefined||(str(p.company)&&p.company.length<=100))&&(p.archived===undefined||typeof p.archived==='boolean');
const person=p=>obj(p)&&fields(p,['id','name','phone'],str)&&p.id&&p.name.trim();
const optionalNum=x=>x===undefined||num(x);
export function validateBackup(d){
 const fail=()=>{throw Error('Invalid or unsupported backup. Use a backup exported by LAXMI ENTERPRISES and review it before importing.');};
 if(!obj(d)||!['products','bills','customers','suppliers','purchases','returns','expenses'].every(k=>Array.isArray(d[k]))||!obj(d.settings))fail();
 if(d.companies!==undefined&&(!Array.isArray(d.companies)||!d.companies.every(n=>str(n)&&n.trim()&&n.length<=100)))fail();
 if(!d.products.every(product)||!unique(d.products)||!d.customers.every(person)||!unique(d.customers)||!d.suppliers.every(person)||!unique(d.suppliers))fail();
 if(!fields(d.settings,['name','address','phone','theme','language','template','paper'],str)||!d.settings.name.trim()||!['light','dark'].includes(d.settings.theme)||!['en','hi'].includes(d.settings.language)||!['traditional','professional','minimal'].includes(d.settings.template)||!['A4','58 mm','80 mm'].includes(d.settings.paper))fail();
 const ids=new Set(d.products.map(p=>p.id)),customers=new Set(d.customers.map(p=>p.id));
 if(!d.bills.every(b=>obj(b)&&fields(b,['id','number','customer','method'],str)&&b.id&&b.number&&date(b.date)&&(!b.customer||customers.has(b.customer))&&fields(b,['paid','subtotal','discount','total'],num)&&optionalNum(b.refunded)&&optionalNum(b.returnCost)&&b.paid+(b.refunded||0)<=b.total+0.00001&&Math.abs(b.subtotal-b.discount-b.total)<0.011&&Array.isArray(b.items)&&b.items.length&&b.items.every(i=>product(i)&&ids.has(i.id)&&fields(i,['qty','rate','factor'],num)&&i.qty>0&&i.factor>0&&optionalNum(i.returned)&&(i.returned||0)<=i.qty)&&Array.isArray(b.payments)&&b.payments.every(p=>obj(p)&&date(p.date)&&num(p.amount)))||!unique(d.bills)||new Set(d.bills.map(b=>b.number)).size!==d.bills.length)fail();
 if(!d.purchases.every(p=>obj(p)&&fields(p,['id','name','supplier'],str)&&(p.company===undefined||(str(p.company)&&p.company.length<=100))&&fields(p,['qty','total'],num)&&date(p.date))||!d.expenses.every(e=>obj(e)&&fields(e,['id','name'],str)&&num(e.amount)&&date(e.date))||!d.returns.every(r=>obj(r)&&fields(r,['bill','name'],str)&&fields(r,['qty','amount'],num)))fail();
 return d;
}
