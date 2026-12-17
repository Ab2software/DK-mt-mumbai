import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Menu, PlusCircle, Wallet } from 'lucide-react';
import api from '../../utils/api';

const UserNavbar = ({ onOpenSidebar, wallet = '0', themeColor = 'blue', onThemeChange, onLogout }) => {
  const [appName, setAppName] = useState('Bharat Matka');

  useEffect(() => {
    api.get('/app-info').then(res => {
      if (res.data?.success === '1' && res.data.data?.app_name) {
        setAppName(res.data.data.app_name);
      }
    }).catch(() => {});
  }, []);

  return (
    <header style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      height: '64px',
      background: 'linear-gradient(135deg, #053FA8 0%, #03256C 100%)',
      borderBottom: '1px solid rgba(255, 255, 255, 0.15)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: '8px',
      padding: '0 10px',
      boxSizing: 'border-box',
      maxWidth: '100vw',
      overflow: 'hidden',
      zIndex: 1000,
      boxShadow: '0 4px 18px rgba(4, 52, 144, 0.28)'
    }}>
      {/* Left: Hamburger Menu & Brand Logo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: '1 1 auto', minWidth: 0, overflow: 'hidden' }}>
        <button
          type="button"
          onClick={onOpenSidebar}
          aria-label="Toggle Menu"
          style={{
            background: 'rgba(255, 255, 255, 0.15)',
            border: '1px solid rgba(255, 255, 255, 0.25)',
            cursor: 'pointer',
            padding: '7px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: '10px',
            transition: 'all 0.2s',
            outline: 'none',
            color: '#ffffff',
            flexShrink: 0
          }}
        >
          <Menu size={20} />
        </button>

        <Link to="/" style={{ display: 'flex', alignItems: 'center', textDecoration: 'none', minWidth: 0, overflow: 'hidden' }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '10px',
            padding: '3px 8px',
            display: 'flex',
            alignItems: 'center',
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.18)',
            maxWidth: '100%'
          }}>
            <img
              src="/img/logo.png"
              alt={`${appName} Logo`}
              style={{
                height: '32px',
                width: 'auto',
                maxWidth: '115px',
                objectFit: 'contain'
              }}
              onError={(e) => {
                e.target.src = '/img/logo.png';
              }}
            />
          </div>
        </Link>
      </div>

      {/* Right: Quick Action Buttons & Balance Chip */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
        <Link
          to="/add-fund"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '4px',
            height: '32px',
            padding: '0 10px',
            borderRadius: '50px',
            background: 'linear-gradient(135deg, #FF7A00 0%, #E65A00 100%)',
            color: '#ffffff',
            fontSize: '0.75rem',
            fontWeight: '800',
            textDecoration: 'none',
            whiteSpace: 'nowrap',
            boxShadow: '0 3px 12px rgba(255, 107, 0, 0.4)',
            boxSizing: 'border-box'
          }}
        >
          <PlusCircle size={14} />
          <span>Deposit</span>
        </Link>

        <Link
          to="/wallet-history"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '5px',
            height: '32px',
            padding: '0 10px',
            borderRadius: '50px',
            backgroundColor: 'rgba(255, 255, 255, 0.2)',
            border: '1px solid rgba(255, 255, 255, 0.35)',
            color: '#ffffff',
            fontSize: '0.78rem',
            fontWeight: '800',
            textDecoration: 'none',
            whiteSpace: 'nowrap',
            boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.15)',
            boxSizing: 'border-box'
          }}
        >
          <Wallet size={14} style={{ color: '#FCD34D', flexShrink: 0 }} />
          <span>₹ {wallet}</span>
        </Link>
      </div>
    </header>
  );
};

export default UserNavbar;
