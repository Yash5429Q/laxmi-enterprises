// One fixed A4 layout for screen preview, printing, PDF downloads and Drive.
export const invoiceColumns=['Sl No.','Item Name','Qty (Pcs)','MRP','Margin','Scheme','Total'];
const money=n=>'₹'+Number(n||0).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
// Use the saved invoice line, never the current product catalogue.
// The scheme column is the final unit rate, not the discount deduction.
import {pricing} from './dealer.js';
function invoiceUnitPrices(i){
 const factor=i.factor||1,net=i.rate/factor;
 let trade=null;
 if(Number(i.schemeValue??0)===0)trade=net;
 else if(i.tradeType!==undefined&&i.tradeMargin!==undefined){
  try{const p=pricing(i,i.schemeValue,i.schemeType||'percent');if(Math.round(p.rate*factor*100)===Math.round(i.rate*100))trade=p.trade;}catch{/* Unknown historical calculation: do not invent a price. */}
 }
 return {trade:trade===null?'—':money(trade),net:money(net)};
}
export function invoiceRows(b){return b.items.map((i,j)=>{const p=invoiceUnitPrices(i);return {cells:[String(j+1),[i.name,i.size].filter(Boolean).join(' · '),String(i.qty*(i.factor||1)),money(i.realPrice??i.price??i.rate/(i.factor||1)),p.trade,p.net,money(i.qty*i.rate)]};});}
export function invoiceSummary(b){return [['Total',money(b.subtotal)],...(b.discount?[['Discount','−'+money(b.discount)]]:[]),['Round-off',(b.roundOff??0)>0?'+ '+money(b.roundOff):(b.roundOff??0)<0?'− '+money(Math.abs(b.roundOff)):money(0)],['Final payable',money(b.total)],['Paid',money(b.paid)],['Returns',money(b.refunded)],['Due',money(Math.max(0,Math.round((b.total-b.paid-(b.refunded||0))*100)/100))]];}
export function renderInvoicePages(b,db,createCanvas=()=>document.createElement('canvas')){
 const W=1680,H=2376,L=80,R=W-80,color='#641b29',gold='#b88a36',edges=[80,175,620,785,1000,1160,1330,1600],top=390,bottom=1830,head=60,minRow=60,lineHeight=37;
 const pages=[];let canvas,ctx,y;
 const font=(size,bold=false,serif=false)=>`${bold?'bold ':''}${size}px ${serif?'Georgia, serif':'Arial, sans-serif'}`;
 function text(value,x,y,max,align='left',size=30,bold=false,ink=color,serif=false){ctx.font=font(size,bold,serif);ctx.textAlign=align;ctx.fillStyle=ink;ctx.fillText(String(value??''),x,y,max)}
 function line(x1,y1,x2,y2,ink='#c9bba5',width=2){ctx.strokeStyle=ink;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()}
 function date(v){const d=new Date(v);return Number.isFinite(d.getTime())?d.toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata',day:'2-digit',month:'2-digit',year:'numeric'}):'—'}
 function start(){canvas=createCanvas();canvas.width=W;canvas.height=H;ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);ctx.strokeStyle=gold;ctx.lineWidth=2;ctx.strokeRect(50,50,W-100,H-100);ctx.strokeRect(57,57,W-114,H-114);text('॥ शुभ लाभ ॥',W/2,110,R-L,'center',32);text(db.settings.name||'LAXMI ENTERPRISES',W/2,184,R-L,'center',61,true,color,true);text(b.id?'CASH / CREDIT MEMO':'DRAFT — NOT A FINAL BILL',W/2,237,R-L,'center',28,false,'#796d63');text([db.settings.address,db.settings.phone].filter(Boolean).join(' · '),W/2,275,R-L,'center',25,false,'#796d63');text('Bill No: '+b.number,L+10,324,720);text('Date: '+date(b.date),R-10,324,720,'right');text('Customer: '+(db.customers.find(c=>c.id===b.customer)?.name||'Walk-in customer'),L+10,367,960);text('Payment: '+b.method,R-10,367,500,'right');ctx.fillStyle='#f4e9d7';ctx.fillRect(L,top,R-L,head);invoiceColumns.forEach((v,j)=>text(v,(edges[j]+edges[j+1])/2,top+39,edges[j+1]-edges[j]-14,'center',25,true));y=top+head;line(L,top,R,top,gold);line(L,y,R,y,gold)}
 function wrap(v,max){ctx.font=font(30);const out=[];let part='';for(const ch of String(v)){if(ch==='\n'||(part&&ctx.measureText(part+ch).width>max)){out.push(part);part=ch==='\n'?'':ch}else part+=ch}out.push(part);return out;}
 function finish(final){if(y<bottom){const remaining=bottom-y,count=Math.max(1,Math.floor(remaining/minRow)),from=y;for(let i=1;i<=count;i++)line(L,from+remaining*i/count,R,from+remaining*i/count);y=bottom;}for(const x of edges)line(x,top,x,bottom);line(L,bottom,R,bottom,gold);if(final){let sy=bottom+43;for(const [label,value] of invoiceSummary(b)){const strong=label==='Final payable';text(label,L+20,sy,740,'left',strong?38:28,strong);text(value,R-16,sy,690,'right',strong?38:28,strong);sy+=strong?53:39;}text('Thank you! Visit again. / धन्यवाद!',W/2,H-130,R-L,'center',27,false,'#796d63')}else{text('Continued on next page',R-12,bottom+65,R-L,'right',30,true)}text('Page '+(pages.length+1),W/2,H-86,R-L,'center',22,false,'#796d63');pages.push(canvas);}
 start();for(const {cells} of invoiceRows(b)){const parts=wrap(cells[1],edges[2]-edges[1]-24);let first=true;while(parts.length){if(y+minRow>bottom){finish(false);start()}const capacity=Math.max(1,Math.floor((bottom-y-18)/lineHeight));const chunk=parts.splice(0,capacity);const height=Math.max(minRow,chunk.length*lineHeight+18);if(y+height>bottom){parts.unshift(...chunk);finish(false);start();continue}chunk.forEach((v,j)=>text(v,edges[1]+12,y+37+j*lineHeight,edges[2]-edges[1]-24,'left',30));if(first)cells.forEach((v,j)=>{if(j!==1)text(v,j===0?(edges[0]+edges[1])/2:edges[j+1]-12,y+37,edges[j+1]-edges[j]-24,j===0?'center':'right',28)});y+=height;line(L,y,R,y);first=false;}}
 finish(true);return pages;
}
