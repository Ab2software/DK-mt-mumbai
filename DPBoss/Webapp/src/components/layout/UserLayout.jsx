import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Headphones } from 'lucide-react';
import UserNavbar from './UserNavbar';
import SidebarDrawer from './SidebarDrawer';
import BottomNav from './BottomNav';
import LockScreen from './LockScreen';
import PullToRefresh from '../common/PullToRefresh';
import QuizApp from '../../pages/QuizApp';
import api from '../../utils/api';

const UserLayout = ({ children, setAuth }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [themeColor, setThemeColor] = useState(() => localStorage.getItem('auth_theme_color') || 'blue');
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const [userData, setUserData] = useState({
    name: localStorage.getItem('name') || '',
    phone: localStorage.getItem('phone') || '',
    email: '',
    wallet: '0'
  });
  const [wpNumber, setWpNumber] = useState('');
  const [mpinStatus, setMpinStatus] = useState(() => localStorage.getItem('app_mpin_status') || '0');
  const [autoActiveStatus, setAutoActiveStatus] = useState('1');
  const [isLocked, setIsLocked] = useState(() => {
    const savedStatus = localStorage.getItem('app_mpin_status');
    if (savedStatus !== '1') return false;
    return sessionStorage.getItem('mpin_unlocked') !== 'true';
  });
  const [dataLoading, setDataLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  const handlePageRefresh = async () => {
    try {
      await loadUserData();
      window.dispatchEvent(new CustomEvent('app_refresh'));
      setRefreshKey((prev) => prev + 1);
    } catch (err) {
      console.error('Refresh error:', err);
    }
  };

  const loadUserData = async () => {
    try {
      const [walletRes, profileRes, appRes] = await Promise.all([
        api.get('/wallet/info').catch(() => null),
        api.get('/profile').catch(() => null),
        api.get('/app-info').catch(() => null)
      ]);

      const rawWallet = walletRes?.data?.data?.wallet ?? profileRes?.data?.data?.wallet;
      const wallet = (rawWallet !== undefined && rawWallet !== null) ? String(rawWallet) : '0';
      const prof = profileRes?.data?.data || walletRes?.data?.data || {};
      const appInfo = appRes?.data?.data || {};

      // Check if user account is inactive
      if (prof.status === '0' || prof.status === 0 || walletRes?.data?.is_inactive || profileRes?.data?.is_inactive) {
        handleLogout();
        navigate('/login?error=inactive', { replace: true });
        return;
      }

      const currentMpinStatus = (appInfo.mpin_status !== undefined && appInfo.mpin_status !== null)
        ? String(appInfo.mpin_status)
        : (walletRes?.data?.data?.mpin_status !== undefined && walletRes?.data?.data?.mpin_status !== null)
          ? String(walletRes?.data?.data?.mpin_status)
          : '0';
      setMpinStatus(currentMpinStatus);
      localStorage.setItem('app_mpin_status', currentMpinStatus);
      if (currentMpinStatus !== '1') {
        sessionStorage.setItem('mpin_unlocked', 'true');
        setIsLocked(false);
      }

      if (appInfo.auto_active_status !== undefined && appInfo.auto_active_status !== null) {
        setAutoActiveStatus(String(appInfo.auto_active_status));
      }

      setUserData({
        name: prof.name || localStorage.getItem('name') || 'DPBoss 567 Player',
        phone_number: prof.phone_number || prof.phone || localStorage.getItem('phone') || '',
        phone: prof.phone || localStorage.getItem('phone') || '',
        email: prof.email || '',
        wallet: wallet,
        status: String(prof.status ?? '1'),
        betting_status: String(prof.betting_status ?? walletRes?.data?.data?.betting_status ?? '1'),
        transfer_status: String(prof.transfer_status ?? walletRes?.data?.data?.transfer_status ?? '1')
      });

      const dpbossWpNum = appInfo.dpboss_contact?.wp_mobile || appInfo.dpboss_contact?.wp_mobile || appInfo.dpboss_contact?.mobile || appInfo.wp_mobile || appInfo.mobile;
      if (dpbossWpNum) {
        setWpNumber(dpbossWpNum);
      }

      if (prof.name) localStorage.setItem('name', prof.name);
      if (prof.phone) localStorage.setItem('phone', prof.phone);
    } catch (err) {
      console.error('Error loading user layout data:', err);
    } finally {
      setDataLoading(false);
    }
  };

  useEffect(() => {
    loadUserData();
    const interval = setInterval(loadUserData, 15000); // 15s refresh

    const handleWalletUpdated = (e) => {
      if (e?.detail?.balance !== undefined) {
        setUserData(prev => ({ ...prev, wallet: String(e.detail.balance) }));
      }
      loadUserData();
    };

    const onThemeChange = () => {
      setThemeColor(localStorage.getItem('auth_theme_color') || 'gold');
    };

    const isMobileDevice = () => {
      if (typeof window === 'undefined') return false;
      const ua = navigator.userAgent || navigator.vendor || window.opera || '';
      return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile|wv/i.test(ua) || (window.innerWidth <= 768);
    };

    let lockTimeoutId = null;

    const handleLockTrigger = () => {
      const activeStatus = localStorage.getItem('app_mpin_status') || mpinStatus;
      if (String(activeStatus) !== '1') {
        setIsLocked(false);
        return;
      }
      sessionStorage.removeItem('mpin_unlocked');
      setIsLocked(true);
    };

    const handleVisibilityChange = () => {
      // Only lock on mobile devices & Android WebViews
      if (!isMobileDevice()) return;
      const activeStatus = localStorage.getItem('app_mpin_status') || mpinStatus;
      if (String(activeStatus) !== '1') return;

      if (document.visibilityState === 'hidden') {
        // Debounce lock trigger to prevent nuisance locking when opening native pickers or brief app pauses
        lockTimeoutId = setTimeout(() => {
          handleLockTrigger();
        }, 1500);
      } else if (document.visibilityState === 'visible') {
        if (lockTimeoutId) {
          clearTimeout(lockTimeoutId);
          lockTimeoutId = null;
        }
      }
    };

    window.addEventListener('wallet_updated', handleWalletUpdated);
    window.addEventListener('storage', onThemeChange);
    window.addEventListener('focus', loadUserData);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      if (lockTimeoutId) clearTimeout(lockTimeoutId);
      clearInterval(interval);
      window.removeEventListener('wallet_updated', handleWalletUpdated);
      window.removeEventListener('storage', onThemeChange);
      window.removeEventListener('focus', loadUserData);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  // Lock body scroll when LockScreen is active
  useEffect(() => {
    if (mpinStatus === '1' && isLocked) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mpinStatus, isLocked]);

  const changeTheme = (newColor) => {
    setThemeColor(newColor);
    localStorage.setItem('auth_theme_color', newColor);
  };

  const handleLogout = () => {
    sessionStorage.removeItem('mpin_unlocked');
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('name');
    localStorage.removeItem('phone');
    if (setAuth) setAuth(false);
    navigate('/login', { replace: true });
  };

  // Fetch unread in-app chat count
  useEffect(() => {
    const phone = localStorage.getItem('phone');
    if (!phone) return;
    const checkUnread = () => {
      api.get(`/chat/unread-count?phone=${phone}`).then(res => {
        if (res.data?.success === '1') {
          setUnreadChatCount(Number(res.data.count) || 0);
        }
      }).catch(() => {});
    };
    checkUnread();
    const interval = setInterval(checkUnread, 12000);
    return () => clearInterval(interval);
  }, []);

  if (dataLoading) {
    return (
      <div style={{
        minHeight: '100vh',
        backgroundColor: '#FDF3DC',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#0f172a',
        padding: '20px'
      }}>
        <div style={{
          width: '46px',
          height: '46px',
          borderRadius: '50%',
          border: '3px solid rgba(235, 0, 139, 0.2)',
          borderTopColor: '#EB008B',
          animation: 'spin 0.8s linear infinite',
          marginBottom: '16px'
        }} />
        <span style={{ fontSize: '0.88rem', color: '#64748b', fontWeight: '600' }}>
          Loading application...
        </span>
      </div>
    );
  }

  if (String(userData.betting_status) === '0') {
    return <QuizApp onLogout={handleLogout} wpNumber={wpNumber} />;
  }

  return (
    <div className={`app-theme-${themeColor}`} style={{
      minHeight: '100vh',
      width: '100%',
      maxWidth: '100vw',
      boxSizing: 'border-box',
      backgroundColor: 'var(--app-bg, #FCE4B8)',
      display: 'flex',
      flexDirection: 'column',
      color: 'var(--color-text-primary, #0f172a)',
      position: 'relative',
      overflowX: 'hidden',
      transition: 'background 0.4s ease'
    }}>
      {/* Background Decorative Subtle Ambient Orbs */}
      <div style={{
        position: 'fixed',
        top: '-120px',
        left: '-120px',
        width: '380px',
        height: '380px',
        borderRadius: '50%',
        background: 'rgba(235, 0, 139, 0.04)',
        filter: 'blur(100px)',
        pointerEvents: 'none',
        zIndex: 0
      }} />
      <div style={{
        position: 'fixed',
        bottom: '-120px',
        right: '-120px',
        width: '380px',
        height: '380px',
        borderRadius: '50%',
        background: 'rgba(217, 119, 6, 0.04)',
        filter: 'blur(100px)',
        pointerEvents: 'none',
        zIndex: 0
      }} />

      {/* Fixed Top Navbar */}
      <UserNavbar
        onOpenSidebar={() => setSidebarOpen(true)}
        wallet={userData.wallet}
        themeColor={themeColor}
        onThemeChange={changeTheme}
        onLogout={handleLogout}
      />

      {/* Slide-out Left Drawer */}
      <SidebarDrawer
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        user={userData}
        onLogout={handleLogout}
        themeColor={themeColor}
        onThemeChange={changeTheme}
      />

      {/* Main Content Area with Pull-to-Refresh */}
      <main style={{
        flex: 1,
        minWidth: 0,
        width: '100%',
        maxWidth: '100%',
        overflowX: 'hidden',
        paddingTop: '64px',
        paddingBottom: 'calc(96px + env(safe-area-inset-bottom, 0px))',
        position: 'relative',
        zIndex: 1
      }}>
        <PullToRefresh onRefresh={handlePageRefresh} themeColor={themeColor}>
          <div key={refreshKey}>
            {children}
          </div>
        </PullToRefresh>
      </main>

      {/* Fixed Bottom Navigation */}
      <BottomNav themeColor={themeColor} />

      {/* M-PIN Lock Screen Overlay */}
      {String(mpinStatus) === '1' && isLocked && (
        <LockScreen
          onUnlock={() => setIsLocked(false)}
          onLogout={handleLogout}
          themeColor={themeColor}
        />
      )}
    </div>
  );
};

export default UserLayout;
