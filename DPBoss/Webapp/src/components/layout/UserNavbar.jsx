import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Menu, PlusCircle, Wallet } from 'lucide-react';
import api from '../../utils/api';

const UserNavbar = ({ onOpenSidebar, wallet = '0', themeColor = 'blue', onThemeChange, onLogout }) => {
  const appName = 'DPBoss 567';

  return (
    <header style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      height: '64px',
      background: 'linear-gradient(135deg, #EB008B 0%, #C4006B 100%)',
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
      boxShadow: '0 4px 18px rgba(235, 0, 139, 0.28)'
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

        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '7px', textDecoration: 'none', minWidth: 0, overflow: 'hidden' }}>
          <img
            src="/img/logo.png"
            alt={`${appName} Logo`}
            style={{
              height: '34px',
              width: '34px',
              borderRadius: '9px',
              objectFit: 'cover',
              border: '1.5px solid rgba(255, 215, 0, 0.8)',
              boxShadow: '0 3px 10px rgba(0, 0, 0, 0.25)',
              flexShrink: 0,
              backgroundColor: '#EB008B'
            }}
            onError={(e) => {
              e.target.src = '/img/logo.png';
            }}
          />
          <span style={{
            color: '#FFFFFF',
            fontSize: 'clamp(0.88rem, 3.6vw, 1.08rem)',
            fontWeight: '800',
            letterSpacing: '-0.02em',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            textShadow: '0 1px 3px rgba(0, 0, 0, 0.35)'
          }}>
            {appName}
          </span>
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
            background: '#ffffff',
            color: '#EB008B',
            fontSize: '0.75rem',
            fontWeight: '800',
            textDecoration: 'none',
            whiteSpace: 'nowrap',
            boxShadow: '0 3px 10px rgba(0, 0, 0, 0.18)',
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
