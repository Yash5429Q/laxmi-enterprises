import type { Bill, CartLine, Draft, Product } from '../types';
export const round = (n:number) => Math.round(n*100)/100;
export function balanceDue(b:Pick<Bill,'total'|'paid'|'refunded'>):number { return Math.max(0,round(b.total-b.paid-(b.refunded||0))); }
export function calculateTotals(lines:Pick<CartLine,'qty'|'rate'>[], rawDiscount:number|string) {
 const subtotal=round(lines.reduce((s,i)=>s+i.qty*i.rate,0));
 const discount=round(Math.min(subtotal,Math.max(0,Number(rawDiscount)||0)));
 return {subtotal,discount,total:round(subtotal-discount)};
}
export function validateCheckout(lines:CartLine[],draft:Draft,products:Product[],total:number):number {
 if(!lines.length)throw Error('Add at least one product.');
 if(!Number.isFinite(total)||total<0)throw Error('Invalid bill total.');
 const paid=draft.method==='Credit'?0:draft.method==='Partial'?Number(draft.paid):total;
 if(!Number.isFinite(paid)||paid<0||paid>total||Math.abs(paid-round(paid))>1e-8)throw Error('Invalid paid amount.');
 if(paid<total&&!draft.customer)throw Error('Select a customer for credit.');
 const demand=new Map<string,number>();
 for(const i of lines){
  const p=products.find(p=>p.id===i.id);
  if(!p)throw Error('Product no longer exists.');
  if(p.archived)throw Error('Product is discontinued. Remove it from the bill.');
  if(!Number.isFinite(i.qty)||i.qty<=0||!Number.isFinite(i.rate)||i.rate<0||!Number.isFinite(i.factor)||i.factor<=0||!(i.factor===1||i.factor===p.pack))throw Error('Invalid quantity or price.');
  demand.set(i.id,(demand.get(i.id)||0)+i.qty*i.factor);
 }
 for(const [id,q] of demand){const stock=products.find(p=>p.id===id)!.stock;if(!Number.isFinite(stock)||q>stock+1e-9)throw Error('Insufficient stock.');}
 return paid;
}
