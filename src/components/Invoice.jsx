import {useMemo} from 'react';
import {Action} from './DashboardParts';
import {balanceDue} from '../services/billing';
import {renderInvoicePages} from '../services/invoiceLayout';
export function Invoice({b,db}){const pages=useMemo(()=>renderInvoicePages(b,db).map(c=>c.toDataURL('image/png')),[b,db]);return <div className="fixed-invoice" aria-label={`Traditional A4 invoice ${b.number}`} >{pages.map((src,j)=><img className="invoice-sheet" key={j} src={src} alt={`Invoice ${b.number}, page ${j+1} of ${pages.length}`} />)}</div>}
export function InvoiceDialog({b,db,cloudMode=false}){return <><div className="invoice-toolbar"><span className="muted">Traditional · A4</span><div className="row"><Action action="print" primary>Print / Save PDF</Action><Action action="pdf">Download PDF</Action><Action action="share">Share text</Action><Action action="sharepdf">Share PDF</Action>{cloudMode&&b.id&&<Action action="driveinvoice">Upload to Drive</Action>}{b.id&&balanceDue(b)>0&&<Action action={'payment:'+b.id}>Record payment</Action>}{b.id&&<Action action={'return:'+b.id}>Return item</Action>}</div></div><div id="invoicepreview"><Invoice b={b} db={db}/></div></>}
