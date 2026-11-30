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

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
