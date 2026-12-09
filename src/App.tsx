import Workspace from './Workspace.jsx';
import CloudGate from './components/CloudGate.jsx';
import {cloudRequested} from './services/cloud.js';
export default function App(){return cloudRequested?<CloudGate/>:<Workspace/>;}
