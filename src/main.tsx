import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { DataProvider, LangProvider } from './data';
import './styles.css';
import './design/names.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode><DataProvider><LangProvider><App /></LangProvider></DataProvider></StrictMode>,
);
// Offline support: on the kiosk (served from its own local server) the service worker precaches the core (~50 MB).
// On a public website that precache would cost every first-time visitor ~50 MB, so it is not registered there, and any
// worker left from an earlier deployment is removed. Force kiosk mode elsewhere with ?kiosk=1 (remembered).
const kioskHost = ['127.0.0.1', 'localhost'].includes(location.hostname) || new URLSearchParams(location.search).has('kiosk') || localStorage.getItem('kiosk.mode') === '1';
if (new URLSearchParams(location.search).has('kiosk')) localStorage.setItem('kiosk.mode', '1');
if ('serviceWorker' in navigator && import.meta.env.PROD && location.protocol.startsWith('http')) {
  if (kioskHost) addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
  else navigator.serviceWorker.getRegistrations().then(rs => rs.forEach(r => r.unregister())).catch(() => {});
}
