import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { DataProvider, LangProvider } from './data';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode><DataProvider><LangProvider><App /></LangProvider></DataProvider></StrictMode>,
);
// Offline support: the service worker precaches the whole kiosk (generated at build time).
if ('serviceWorker' in navigator && import.meta.env.PROD && location.protocol.startsWith('http')) {
  addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
