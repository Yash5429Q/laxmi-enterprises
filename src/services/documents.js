import {batches,quantityLabel,pricing,tradeMarginLabel} from './dealer';
import {balanceDue} from './billing';
import {renderInvoicePages} from './invoiceLayout';
export const fileName=b=>String(b.number||'DRAFT').replace(/[^\w.-]/g,'_')+'.pdf';
export function downloadBlob(name,blob){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}
// Use the same page renderer as the on-screen invoice and browser printing.
export async function invoicePdf(b,db){
 const {jsPDF}=await import('jspdf');const pdf=new jsPDF({orientation:'portrait',unit:'mm',format:'a4',compress:true});
 for(const [j,canvas] of renderInvoicePages(b,db).entries()){if(j)pdf.addPage('a4','portrait');pdf.addImage(canvas.toDataURL('image/png'),'PNG',0,0,210,297,undefined,'FAST');}
 return pdf.output('blob');
}
export async function excelReport(db){const {default:writeExcelFile}=await import('write-excel-file/universal');const sheets=[];
 function sheet(name,headers,rows){sheets.push({sheet:name,columns:headers.map((_,i)=>({width:i===0?26:20})),stickyRowsCount:1,data:[headers.map(value=>({value,fontWeight:'bold',textColor:'#FFFFFF',backgroundColor:'#801F30'})),...rows.map(row=>row.map(v=>v??null))]})}
 sheet('Sales',['Bill','Date','Total','Paid','Returns','Due','Round-off'],db.bills.map(b=>[b.number,b.date,b.total,b.paid,b.refunded||0,balanceDue(b),b.roundOff??0]));
 sheet('Sale items',['Bill','Product','Quantity','Pack factor','Rate','Cost per base unit','Company','MRP','Trade margin','Trade type','Scheme','Scheme type','CLD / pieces','Batch cost total'],db.bills.flatMap(b=>b.items.map(i=>[b.number,i.name,i.qty,i.factor,i.rate,i.cost,i.company||'',i.realPrice??i.price,i.tradeMargin??0,i.tradeType||'',i.schemeValue??0,i.schemeType||'',b.pricingVersion===2?quantityLabel(i,i.qty*i.factor):'Historical',i.costTotal??i.cost*i.qty*i.factor])));
 sheet('Inventory',['Product','Category','Company','Pieces per CLD','Stock pieces','Purchase price','Trade price','Discontinued'],db.products.map(p=>[p.name,p.category,p.company||'',p.pack*(p.setsPerCarton||1),p.stock,p.cost,pricing(p).rate,Boolean(p.archived)]));
 sheet('Stock batches',['Product','Company','Batch','Pieces','Cost per piece','Expiry','Received'],db.products.flatMap(p=>batches(p).map(b=>[p.name,p.company||'',b.number||b.id,b.qty,b.cost,b.expiry,b.received])));
 sheet('Expenses',['Date','Description','Amount'],db.expenses.map(e=>[e.date,e.name,e.amount]));sheet('Purchases',['Date','Product','Quantity','Total','Company'],db.purchases.map(p=>[p.date,p.name,p.qty,p.total,p.company||'']));
 return await writeExcelFile(sheets).toBlob();
}
