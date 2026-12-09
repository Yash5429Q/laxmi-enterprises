import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import '../style.css';
import App from './App';
const root=createRoot(document.getElementById('root')!);
flushSync(()=>root.render(<App/>));
// Transitional adapter: existing tested business workflows retain their DOM ownership.
void import('./legacy.js');
if(import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(console.warn);
