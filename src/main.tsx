import React from 'react';
import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import '../style.css';
function App(){return <><aside id="sidebar"><div className="brand"><img src="./icon.svg" alt="Lotus emblem"/><div>शुभ लाभ<br/><strong>LAXMI</strong><small>ENTERPRISES</small></div></div><nav id="nav"/><div className="sidefoot">v0.2.0 · Local demo</div></aside><main><header><button id="menu" aria-label="Menu">☰</button><span id="crumb"/><span className="spacer"/><span id="connection"/><button id="lang">हिन्दी</button><button id="theme" aria-label="Toggle theme">◐</button><span className="admin">Admin</span></header><section id="content"/></main><div id="modal" hidden/><div id="printarea"/></>}
const root=createRoot(document.getElementById('root')!);
flushSync(()=>root.render(<App/>));
// Transitional adapter: existing tested business workflows retain their DOM ownership.
void import('./legacy.js');
if(import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(console.warn);
