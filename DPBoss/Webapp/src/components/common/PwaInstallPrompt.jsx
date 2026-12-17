import React, { useState, useEffect } from 'react';
import { Download, X, Share, PlusSquare, Smartphone } from 'lucide-react';

const PwaInstallPrompt = () => {
  const [deferredPrompt, setDeferredPrompt] = useState(() => window.__deferredPwaPrompt || null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [showManualGuide, setShowManualGuide] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true;
    setIsStandalone(standalone);

    const ua = window.navigator.userAgent.toLowerCase();
    const iosDevice = /iphone|ipad|ipod/.test(ua);
    setIsIos(iosDevice);

    const handleReady = () => {
      if (window.__deferredPwaPrompt) {
        setDeferredPrompt(window.__deferredPwaPrompt);
      }
    };
    const handleBeforeInstall = (e) => {
      e.preventDefault();
      window.__deferredPwaPrompt = e;
      setDeferredPrompt(e);
    };
    const handleInstalled = () => {
      window.__deferredPwaPrompt = null;
      setDeferredPrompt(null);
      setIsStandalone(true);
      sessionStorage.removeItem('pwa_force_install');
    };

    window.addEventListener('pwa_prompt_ready', handleReady);
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);

    // If user came from landing page ?install=1, show prompt prominently
    const params = new URLSearchParams(window.location.search);
    const installParam = params.get('install') || sessionStorage.getItem('pwa_force_install');
    if (installParam === '1' || installParam === 'ios') {
      sessionStorage.setItem('pwa_force_install', installParam);
      setDismissed(false);
      sessionStorage.removeItem('pwa_banner_dismissed');
      if (installParam === 'ios' || (!window.__deferredPwaPrompt && iosDevice)) {
        setShowManualGuide(true);
      }
    } else if (sessionStorage.getItem('pwa_banner_dismissed') === '1') {
      setDismissed(true);
    }

    return () => {
      window.removeEventListener('pwa_prompt_ready', handleReady);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  if (isStandalone || dismissed) return null;

  // Hide on admin routes
  if (window.location.pathname.startsWith('/admin')) return null;

  const params = new URLSearchParams(window.location.search);
  const installParam = params.get('install') || sessionStorage.getItem('pwa_force_install');
  const forcedInstall = installParam === '1' || installParam === 'ios';

  // Show banner if native prompt is ready, or on iOS, or when opened via ?install=1
  if (!deferredPrompt && !isIos && !forcedInstall) return null;

  const handleInstallClick = async () => {
    const promptEvent = deferredPrompt || window.__deferredPwaPrompt;
    if (promptEvent) {
      promptEvent.prompt();
      const { outcome } = await promptEvent.userChoice;
      if (outcome === 'accepted') {
        window.__deferredPwaPrompt = null;
        setDeferredPrompt(null);
        setIsStandalone(true);
        sessionStorage.removeItem('pwa_force_install');
      }
      return;
    }
    setShowManualGuide(true);
  };

  const handleDismiss = () => {
    setDismissed(true);
    setShowManualGuide(false);
    sessionStorage.setItem('pwa_banner_dismissed', '1');
    sessionStorage.removeItem('pwa_force_install');
  };

  return (
    <>
      <div
        style={{
          position: 'fixed',
          bottom: '74px',
          left: '12px',
          right: '12px',
          maxWidth: '460px',
          margin: '0 auto',
          backgroundColor: '#ffffff',
          border: '1.5px solid #fecaca',
          borderRadius: '16px',
          padding: '12px 14px',
          boxShadow: '0 12px 32px rgba(235, 0, 139, 0.2)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          zIndex: 10002
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
          <img
            src="/img/logo.png"
            alt="DPBoss 567"
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '10px',
              objectFit: 'cover',
              flexShrink: 0,
              border: '1px solid #fee2e2'
            }}
          />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: '800', fontSize: '0.92rem', color: '#0f172a', lineHeight: 1.2 }}>
              Install DPBoss 567 App
            </div>
            <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '2px' }}>
              {isIos ? 'Add to Home Screen (iOS App)' : 'Direct install on Android — Fast & Safe'}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
          <button
            type="button"
            onClick={handleInstallClick}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              background: 'linear-gradient(135deg, #EB008B 0%, #C4006B 100%)',
              color: '#ffffff',
              border: 'none',
              borderRadius: '50px',
              padding: '8px 14px',
              fontSize: '0.8rem',
              fontWeight: '800',
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(235, 0, 139, 0.3)'
            }}
          >
            <Download size={14} />
            <span>{isIos ? 'How to Add' : 'Install'}</span>
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Close install banner"
            style={{
              background: '#f1f5f9',
              color: '#64748b',
              border: 'none',
              borderRadius: '50%',
              width: '28px',
              height: '28px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer'
            }}
          >
            <X size={15} />
          </button>
        </div>
      </div>

      {showManualGuide && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.65)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            zIndex: 10010
          }}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '20px',
              maxWidth: '380px',
              width: '100%',
              padding: '22px',
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.25)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: '800', color: '#0f172a', fontSize: '1.05rem' }}>
                <Smartphone size={20} style={{ color: '#EB008B' }} />
                <span>Install DPBoss 567 App</span>
              </div>
              <button
                type="button"
                onClick={() => setShowManualGuide(false)}
                style={{ background: '#f1f5f9', border: 'none', borderRadius: '50%', width: '30px', height: '30px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#475569' }}
              >
                <X size={16} />
              </button>
            </div>

            {isIos ? (
              <ol style={{ margin: 0, paddingLeft: '18px', color: '#334155', fontSize: '0.88rem', lineHeight: 1.65 }}>
                <li>
                  Tap the <strong>Share</strong> icon <Share size={14} style={{ display: 'inline', verticalAlign: 'middle' }} /> at the bottom of Safari.
                </li>
                <li>
                  Scroll down and tap <strong>Add to Home Screen</strong> <PlusSquare size={14} style={{ display: 'inline', verticalAlign: 'middle' }} />.
                </li>
                <li>
                  Tap <strong>Add</strong> — DPBoss 567 app icon will appear on your Home Screen!
                </li>
              </ol>
            ) : (
              <ol style={{ margin: 0, paddingLeft: '18px', color: '#334155', fontSize: '0.88rem', lineHeight: 1.65 }}>
                <li>Tap the <strong>⋮ (3 dots)</strong> menu at the top-right of Chrome.</li>
                <li>Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.</li>
                <li>Tap <strong>Install</strong> — DPBoss 567 will install directly on your Android phone (No APK needed!).</li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowManualGuide(false)}
              style={{
                width: '100%',
                marginTop: '16px',
                padding: '11px',
                borderRadius: '50px',
                border: 'none',
                background: 'linear-gradient(135deg, #EB008B 0%, #C4006B 100%)',
                color: '#ffffff',
                fontWeight: '800',
                fontSize: '0.9rem',
                cursor: 'pointer'
              }}
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default PwaInstallPrompt;

