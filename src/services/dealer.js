// Quantities are stored in pieces; monetary rates are per piece.
export const cash=n=>Math.round((n+Number.EPSILON)*100)/100;
export function integer(v,min=0){const n=Number(v);if(!Number.isSafeInteger(n)||n<min)throw Error('Enter a valid whole quantity.');return n}
export function amount(v){const n=Number(v);if(!Number.isFinite(n)||n<0)throw Error('Enter a non-negative amount.');return n}
// Legacy packaging factors are read only to preserve existing stock and invoices.
export const cldSize=p=>integer(p.pack,1)*integer(p.setsPerCarton||1,1);
export function pieces(p,v){return integer(integer(v.cartons||0)*cldSize(p)+integer(v.qty||0));}
export function splitQuantity(p,q){q=integer(q);const size=cldSize(p);return {cld:Math.floor(q/size),pieces:q%size};}
export function quantityLabel(p,q){const v=splitQuantity(p,q);return `${v.cld} CLD + ${v.pieces} pieces`;}
// Decimal rational arithmetic prevents floating-point truncation at paise boundaries.
function fraction(v){const n=amount(v);const [mantissa,exponent='0']=String(n).toLowerCase().split('e');const [whole,decimal='']=mantissa.split('.');const scale=decimal.length-Number(exponent);const numerator=BigInt(whole+decimal);return scale>=0?[numerator,10n**BigInt(scale)]:[numerator*10n**BigInt(-scale),1n];}
export function pricing(p,scheme=0,type='percent'){
 const real=amount(p.realPrice??p.price),m=amount(p.tradeMargin||0),s=amount(scheme);
 if(!['percent','amount'].includes(type)||(type==='percent'&&s>100))throw Error('Invalid scheme discount.');
 const [rn,rd]=fraction(real),[mn,md]=fraction(m),[sn,sd]=fraction(s);
 if(p.tradeType==='factor'&&m<1)throw Error('Trade margin factor must be at least 1.');
 const tn=p.tradeType==='factor'?rn*md*100n:p.tradeType==='amount'?(rn*md-mn*rd)*100n:rn*md*10000n;
 const td=p.tradeType==='factor'?rd*mn:p.tradeType==='amount'?rd*md:rd*(100n*md+mn);
 if(tn<0n)throw Error('Trade margin exceeds MRP.');const tp=tn/td;
 const nn=type==='amount'?tp*sd-sn*100n:tp*(100n*sd-sn);
 const nd=type==='amount'?sd:100n*sd;
 if(nn<0n)throw Error('Scheme exceeds trade price.');const np=nn/nd;
 if(tp>BigInt(Number.MAX_SAFE_INTEGER)||np>BigInt(Number.MAX_SAFE_INTEGER))throw Error('Price exceeds supported range.');
 const trade=Number(tp)/100,rate=Number(np)/100;
 return {real,trade,margin:cash(real-trade),discount:cash(trade-rate),rate};
}
// Existing percentage/amount records retain their original pricing until explicitly edited.
export function tradeFactorForEdit(p){if(p.tradeType==='factor')return p.tradeMargin; if(p.tradeType==='amount'){const r=amount(p.realPrice??p.price),t=amount(p.tradeMargin||0);return r>t?Number((r/(r-t)).toFixed(8)):1;}return Number((1+Number(p.tradeMargin||0)/100).toFixed(8));}
export function tradeMarginLabel(p){return p.tradeType==='factor'?String(p.tradeMargin??1)+' (factor)':String(p.tradeMargin||0)+(p.tradeType==='amount'?' ₹/pc':'%');}
export const today=()=>{const f=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());return ['year','month','day'].map(k=>f.find(x=>x.type===k).value).join('-')};
export function batches(p){return p.batches??(p.stock>0?[{id:'legacy-'+p.id,qty:p.stock,cost:p.cost,expiry:p.expiry||'',received:'',number:''}]:[])}
export function eligible(p,b,date=today()){return !b.blocked&&(!b.expiry||b.expiry>date)}
export function sellable(p,date=today()){return batches(p).filter(b=>eligible(p,b,date)).reduce((s,b)=>s+b.qty,0)}
export function refreshStock(p){p.stock=p.batches.reduce((s,b)=>s+b.qty,0);p.expiry=p.batches.filter(b=>b.qty>0&&b.expiry).map(b=>b.expiry).sort()[0]||'';return p}
export function receive(p,q,c,expiry,number='',id=crypto.randomUUID()){p.batches=batches(p);if(expiry&&(!/^\d{4}-\d{2}-\d{2}$/.test(expiry)||!Number.isFinite(Date.parse(expiry))||new Date(expiry).toISOString().slice(0,10)!==expiry))throw Error("Invalid expiry date.");p.batches.push({id,qty:integer(q,1),cost:amount(c),expiry:expiry||'',number,received:new Date().toISOString()});return refreshStock(p)}
export function allocate(p,q,date=today()){let left=integer(q,1);if(sellable(p,date)<left)throw Error('Insufficient sellable stock: '+p.name);p.batches=batches(p);const out=[];for(const b of [...p.batches].sort((a,b)=>(a.expiry||'9999').localeCompare(b.expiry||'9999')||a.received.localeCompare(b.received)||a.id.localeCompare(b.id))){if(!eligible(p,b,date))continue;const take=Math.min(left,b.qty);if(take>0){out.push({id:b.id,qty:take,cost:b.cost,expiry:b.expiry});b.qty-=take;left-=take}if(!left)break}if(left)throw Error('Insufficient sellable stock: '+p.name);refreshStock(p);return out}
export function consumeBill(db,b,verify=false){for(const i of b.items){const p=db.products.find(x=>x.id===i.id);if(!p||p.archived)throw Error('Product unavailable.');if(b.pricingVersion===2||i.realPrice!==undefined||p.realPrice!==undefined){const r=pricing(p,i.schemeValue,i.schemeType,i.discountMethod);if(cash(r.rate*i.factor)!==i.rate||cldSize(p)!==cldSize(i)||(p.realPrice??p.price)!==(i.realPrice??i.price)||p.tradeMargin!==i.tradeMargin||p.tradeType!==i.tradeType)throw Error('Product price or packaging changed.');}if(verify&&!i.allocations&&i.cost!==p.cost)throw Error('Pending purchase cost changed.');const allocations=allocate(p,i.qty*i.factor);if(verify&&i.allocations&&JSON.stringify(allocations)!==JSON.stringify(i.allocations))throw Error('Batch allocation changed; review and recreate the pending bill.');if(b.id)for(const a of allocations)(db.stockMovements??=[]).push({id:crypto.randomUUID(),productId:p.id,name:p.name,company:p.company||'',batchId:a.id,kind:'sale',delta:-a.qty,cost:a.cost,credit:0,reason:b.number,date:b.date});i.allocations=allocations;i.costTotal=cash(allocations.reduce((s,a)=>s+a.qty*a.cost,0));i.cost=i.costTotal/(i.qty*i.factor);}}
