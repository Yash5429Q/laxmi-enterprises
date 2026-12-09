import type { ReactNode } from 'react';
export const money=(n:number)=>'₹'+Number(n).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
export function Metric({label,value,note}:{label:string;value:number;note:string}){return <div className="metric"><small>{label}</small><strong>{money(value)}</strong><small>{note}</small></div>}
export function Panel({title,children}:{title:string;children:ReactNode}){return <div className="panel"><h2>{title}</h2>{children}</div>}
export function Action({action,children,primary=false}:{action:string;children:ReactNode;primary?:boolean}){return <button className={primary?'primary':undefined} data-action={action}>{children}</button>}
export function DataTable({headers,rows}:{headers:string[];rows:ReactNode[][]}){return <div className="scroll"><table><thead><tr>{headers.map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{rows.length?rows.map((r,i)=><tr key={i}>{r.map((c,j)=><td key={j}>{c}</td>)}</tr>):<tr><td colSpan={headers.length} className="muted">No records yet</td></tr>}</tbody></table></div>}
