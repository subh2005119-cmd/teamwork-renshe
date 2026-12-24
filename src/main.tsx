import React from 'react';
import { gotoVSCode, Inspector } from 'react-dev-inspector';
import ReactDOM from 'react-dom/client';
import '../tailwind.css';
import { installStaticDemoRuntime } from './demo-static-runtime';
import App from './app';
import './global.less';
import './styles/renshe.css';

if (import.meta.env.VITE_STATIC_DEMO === 'true') {
  installStaticDemoRuntime();
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Inspector keys={['alt', 'c']} onInspectElement={gotoVSCode} />
    <App />
  </React.StrictMode>,
);
