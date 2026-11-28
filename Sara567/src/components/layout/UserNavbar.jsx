import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Menu, PlusCircle, Wallet } from 'lucide-react';
import api from '../../utils/api';

const UserNavbar = ({ onOpenSidebar, wallet = '0', themeColor = 'blue', onThemeChange, onLogout }) => {
  const [appName, setAppName] = useState('Sara 567');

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
      background: 'linear-gradient(135deg, #E60000 0%, #B80000 100%)',
      borderBottom: '1px solid rgba(255, 255, 255, 0.15)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 16px',
      zIndex: 1000,
      boxShadow: '0 4px 18px rgba(230, 0, 0, 0.28)'
    }}>
      {/* Left: Hamburger Menu & Brand Logo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button
          type="button"
          onClick={onOpenSidebar}
          aria-label="Toggle Menu"
          style={{
            background: 'rgba(255, 255, 255, 0.15)',
            border: '1px solid rgba(255, 255, 255, 0.25)',
            cursor: 'pointer',
            padding: '8px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: '10px',
            transition: 'all 0.2s',
            outline: 'none',
            color: '#ffffff'
          }}
        >
          <Menu size={22} />
        </button>

        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none', minWidth: 0 }}>
          <img
            src="/img/logo.png"
            alt={`${appName} Logo`}
            style={{
              height: '40px',
              width: '40px',
              borderRadius: '10px',
              objectFit: 'cover',
              border: '1.5px solid rgba(255, 255, 255, 0.65)',
              boxShadow: '0 3px 10px rgba(0, 0, 0, 0.22)',
              flexShrink: 0,
              backgroundColor: '#E60000'
            }}
            onError={(e) => {
              e.target.src = '/img/logo.png';
            }}
          />
          <span style={{
            color: '#ffffff',
            fontSize: '1.12rem',
            fontWeight: '800',
            letterSpacing: '-0.02em',
            whiteSpace: 'nowrap',
            textShadow: '0 1px 3px rgba(0, 0, 0, 0.2)'
          }}>
            {appName}
          </span>
        </Link>
      </div>

      {/* Right: Quick Action Buttons & Balance Chip */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
        <Link
          to="/add-fund"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '5px',
            height: '36px',
            padding: '0 13px',
            borderRadius: '50px',
            background: '#ffffff',
            color: '#D90000',
            fontSize: '0.82rem',
            fontWeight: '800',
            textDecoration: 'none',
            boxShadow: '0 3px 10px rgba(0, 0, 0, 0.18)',
            boxSizing: 'border-box'
          }}
        >
          <PlusCircle size={16} />
          <span>Deposit</span>
        </Link>

        <Link
          to="/wallet-history"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            height: '36px',
            padding: '0 14px',
            borderRadius: '50px',
            backgroundColor: 'rgba(255, 255, 255, 0.2)',
            border: '1px solid rgba(255, 255, 255, 0.35)',
            color: '#ffffff',
            fontSize: '0.88rem',
            fontWeight: '800',
            textDecoration: 'none',
            boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.15)',
            boxSizing: 'border-box'
          }}
        >
          <Wallet size={16} style={{ color: '#FCD34D' }} />
          <span>₹ {wallet}</span>
        </Link>
      </div>
    </header>
  );
};

export default UserNavbar;
