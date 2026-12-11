import {batches,integer,cash,refreshStock,today} from './dealer.js';
export function recordMovement(db,p,b,kind,delta,reason='',credit=0){
 (db.stockMovements??=[]).push({id:crypto.randomUUID(),productId:p.id,name:p.name,company:p.company||'',batchId:b.id,kind,delta,cost:b.cost,credit,reason,date:new Date().toISOString()});
}
export function changeBatch(db,productId,batchId,kind,quantity,reason,credit=0,date=today()){
 const p=db.products.find(x=>x.id===productId);if(!p)throw Error('Product unavailable.');
 p.batches=batches(p);const b=p.batches.find(x=>x.id===batchId);if(!b)throw Error('Batch unavailable.');
 reason=String(reason||'').trim();if(!reason)throw Error('Enter a reason.');
 if(kind==='quarantine'||kind==='release'){if(!b.qty)throw Error('Batch is empty.');if(Number(credit)!==0||Number(quantity)!==0)throw Error('Quarantine and release apply to the entire batch; leave quantity and credit at zero.');if(kind==='release'&&b.expiry&&b.expiry<=date)throw Error('Expired stock cannot be released for sale.');b.blocked=kind==='quarantine';recordMovement(db,p,b,kind,0,reason);return refreshStock(p)}
 if(!['damage','disposal','supplier return','adjustment out'].includes(kind))throw Error('Invalid stock operation.');
 const q=integer(quantity,1);if(q>b.qty)throw Error('Quantity exceeds batch stock.');
 if(kind==='disposal'&&(!b.expiry||b.expiry>date))throw Error('Only expired or today-expiring stock can use expiry disposal.');
 credit=Number(credit);if(!Number.isFinite(credit)||credit<0||(kind!=='supplier return'&&credit!==0)||credit>cash(q*b.cost))throw Error('Invalid supplier credit.');
 b.qty-=q;recordMovement(db,p,b,kind,-q,reason,credit);return refreshStock(p);
}
export function pricingHistory(db,p,n){const keys=['cost','realPrice','tradeMargin','tradeType','pack','setsPerCarton'];const before=Object.fromEntries(keys.map(k=>[k,p[k]??null])),after=Object.fromEntries(keys.map(k=>[k,n[k]??null]));if(JSON.stringify(before)!==JSON.stringify(after))(db.priceHistory??=[]).push({id:crypto.randomUUID(),productId:p.id,name:p.name,date:new Date().toISOString(),before,after});}
export function stockLoss(db,month){return cash((db.stockMovements||[]).filter(m=>m.delta<0&&["damage","disposal","supplier return","adjustment out"].includes(m.kind)&&(!month||m.date.slice(0,7)===month)).reduce((s,m)=>s-m.delta*m.cost-m.credit,0))}
