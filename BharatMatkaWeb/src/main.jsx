import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// Capture native Android/Chrome PWA install prompt early before React mounts
window.__deferredPwaPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  window.__deferredPwaPrompt = e;
  window.dispatchEvent(new Event('pwa_prompt_ready'));
});

// Preserve ?install=1 or ?install=ios across initial React Router /login redirect
try {
  const pwaParams = new URLSearchParams(window.location.search);
  const installParam = pwaParams.get('install');
  if (installParam === '1' || installParam === 'ios') {
    sessionStorage.setItem('pwa_force_install', installParam);
    sessionStorage.removeItem('pwa_banner_dismissed');
  }
} catch (e) {}

// Register Service Worker so Bharat Matka is installable directly on Android/iOS as a PWA
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

// Track PWA App Install for Admin Analytics
const trackPwaInstall = () => {
  try {
    if (localStorage.getItem('_pwa_install_tracked')) return;
    localStorage.setItem('_pwa_install_tracked', '1');
    const apiBase = import.meta.env.VITE_API_URL || (window.location.hostname === 'localhost' ? 'http://localhost:5001/api' : 'https://backend-mt-dk.onrender.com/api');
    fetch(`${apiBase}/analytics/track`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ website_key: 'bharat_matka', event_type: 'app_install', page_path: window.location.pathname }),
      keepalive: true
    }).catch(() => {});
  } catch (e) {}
};
window.addEventListener('appinstalled', trackPwaInstall);
if (window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true) {
  trackPwaInstall();
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
