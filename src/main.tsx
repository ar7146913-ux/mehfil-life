import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  try {
    void navigator.serviceWorker
      .getRegistrations()
      .then((registrations) => {
        registrations.forEach((registration) => {
          void registration.unregister();
        });
      })
      .catch(() => {});
    if ('caches' in window) {
      void caches
        .keys()
        .then((keys) => {
          keys
            .filter((k) => k.includes('workbox') || k.includes('precache') || k.includes('pwa'))
            .forEach((k) => {
              void caches.delete(k);
            });
        })
        .catch(() => {});
    }
  } catch {}
}

createRoot(document.getElementById('root')!).render(<App />);
