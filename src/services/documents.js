import {balanceDue} from './billing';
export const fileName=b=>String(b.number||'DRAFT').replace(/[^\w.-]/g,'_')+'.pdf';
export function downloadBlob(name,blob){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}
const amount=x=>'₹'+Number(x).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
// Canvas text preserves Unicode using available device fonts. Page breaks occur between lines.
export async function invoicePdf(b,db,template='traditional',paper='A4'){
 const {jsPDF}=await import('jspdf');const width=paper==='58 mm'?58:paper==='80 mm'?80:210,height=paper==='A4'?297:200;
 const pdf=new jsPDF({orientation:'portrait',unit:'mm',format:[width,height],compress:true});const scale=8,W=Math.round(width*scale),H=Math.round(height*scale),m=paper==='A4'?80:32,fs=paper==='A4'?30:23,lh=Math.ceil(fs*1.55);let canvas,ctx,y,n=0;
 const color=template==='minimal'?'#202020':template==='professional'?'#99752b':'#801f30';
 function flush(){if(n++)pdf.addPage([width,height],'portrait');pdf.addImage(canvas.toDataURL('image/png'),'PNG',0,0,width,height,undefined,'FAST')}
 function start(){canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);y=m;if(template==='traditional'){ctx.strokeStyle='#B88A28';ctx.lineWidth=2;ctx.strokeRect(m/2,m/2,W-m,H-m);ctx.font=`${fs}px Arial, sans-serif`;ctx.fillStyle='#B88A28';ctx.textAlign='center';ctx.fillText('॥ शुभ लाभ ॥',W/2,y+fs,W-2*m);y+=lh;}ctx.font=`bold ${fs+5}px ${template==='traditional'?'Georgia, serif':'Arial, sans-serif'}`;ctx.fillStyle=color;ctx.textAlign='center';ctx.fillText(db.settings.name||'LAXMI ENTERPRISES',W/2,y+fs,W-2*m);y+=lh*1.5;ctx.strokeStyle=color;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(m,y);ctx.lineTo(W-m,y);ctx.stroke();y+=lh/2;ctx.textAlign='left';ctx.font=`${fs}px Arial, sans-serif`;ctx.fillStyle='#222'}
 function line(value,bold=false){const text=String(value??'');ctx.font=`${bold?'bold ':''}${fs}px Arial, sans-serif`;let part='';const pieces=Array.from(text);for(const ch of pieces){if(ch==='\n'||(part&&ctx.measureText(part+ch).width>W-2*m)){draw(part,bold);part=ch==='\n'?'':ch}else part+=ch}draw(part,bold)}
 function draw(text,bold){if(y+lh>H-m){flush();start();ctx.font=`${fs}px Arial, sans-serif`;ctx.fillText(`${b.number} (continued)`,m,y+fs,W-2*m);y+=lh*2}ctx.font=`${bold?'bold ':''}${fs}px Arial, sans-serif`;ctx.fillStyle=bold?color:'#222';ctx.fillText(text,m,y+fs,W-2*m);y+=lh}
 start();if(db.settings.address)line(db.settings.address);if(db.settings.phone)line(db.settings.phone);line(b.id?'CASH / CREDIT MEMO':'DRAFT — NOT A FINAL BILL',true);line(`Bill: ${b.number}`);line(`Date: ${new Date(b.date).toLocaleDateString('en-IN')}`);line(`Customer: ${db.customers.find(c=>c.id===b.customer)?.name||'Walk-in customer'}`);line(`Payment: ${b.method}`);line('Items',true);
 for(const [i,item] of b.items.entries()){line(`${i+1}. ${item.name}${item.factor>1?' (pack '+item.factor+')':''}`,true);line(`${item.qty} × ${amount(item.rate)} = ${amount(item.qty*item.rate)}`)}
 line(`Subtotal: ${amount(b.subtotal)}`);line(`Discount: ${amount(b.discount)}`);line(`Total: ${amount(b.total)}`,true);line(`Paid: ${amount(b.paid)}`);line(`Returns: ${amount(b.refunded||0)}`);line(`Due: ${amount(balanceDue(b))}`,true);line('Thank you! Visit again. / धन्यवाद!');flush();return pdf.output('blob');
}
export async function excelReport(db){const {default:writeExcelFile}=await import('write-excel-file/universal');const sheets=[];
 function sheet(name,headers,rows){sheets.push({sheet:name,columns:headers.map((_,i)=>({width:i===0?26:20})),stickyRowsCount:1,data:[headers.map(value=>({value,fontWeight:'bold',textColor:'#FFFFFF',backgroundColor:'#801F30'})),...rows.map(row=>row.map(v=>v??null))]})}
 sheet('Sales',['Bill','Date','Total','Paid','Returns','Due'],db.bills.map(b=>[b.number,b.date,b.total,b.paid,b.refunded||0,balanceDue(b)]));
 sheet('Sale items',['Bill','Product','Quantity','Pack factor','Rate','Cost per base unit'],db.bills.flatMap(b=>b.items.map(i=>[b.number,i.name,i.qty,i.factor,i.rate,i.cost])));
 sheet('Inventory',['Product','Category','Barcode','Unit','Stock','Purchase price','Selling price','Discontinued'],db.products.map(p=>[p.name,p.category,p.barcode,p.unit,p.stock,p.cost,p.price,Boolean(p.archived)]));
 sheet('Expenses',['Date','Description','Amount'],db.expenses.map(e=>[e.date,e.name,e.amount]));sheet('Purchases',['Date','Product','Quantity','Total'],db.purchases.map(p=>[p.date,p.name,p.qty,p.total]));
 return await writeExcelFile(sheets).toBlob();
}
