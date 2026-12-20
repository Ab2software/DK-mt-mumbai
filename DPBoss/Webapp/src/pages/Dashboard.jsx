import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Play, BarChart3, PlusCircle, ArrowUpRight, Trophy, Megaphone, Clock, Sparkles, HelpCircle } from 'lucide-react';
import api from '../utils/api';
import { compareMarketTimes } from '../utils/timeSort';

const Dashboard = () => {
  const [games, setGames] = useState([]);
  const [sortBy, setSortBy] = useState('time_asc');
  const [marketFilter, setMarketFilter] = useState('all');
  const [alertMsg, setAlertMsg] = useState('Welcome to DPBoss 567! Place your bets wisely.');
  const [welcomeToast, setWelcomeToast] = useState(null);
  const [wpNumber, setWpNumber] = useState('');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    try {
      const justRegistered = sessionStorage.getItem('just_registered_welcome');
      if (justRegistered) {
        sessionStorage.removeItem('just_registered_welcome');
        setWelcomeToast(`🎉 Welcome, ${justRegistered}! Your account has been registered successfully.`);
        setTimeout(() => setWelcomeToast(null), 8000);
      }
    } catch (e) { }
  }, []);

  const loadData = async () => {
    try {
      const [gamesRes, walletRes, appRes] = await Promise.all([
        api.get('/games').catch(() => null),
        api.get('/wallet/info').catch(() => null),
        api.get('/app-info').catch(() => null)
      ]);

      if (gamesRes?.data?.result) {
        const sorted = [...gamesRes.data.result].sort(compareMarketTimes);
        setGames(sorted);
      }

      if (appRes?.data?.data || walletRes?.data?.data) {
        const dpbossWp = appRes?.data?.data?.dpboss_contact?.wp_mobile;
        const wp = dpbossWp || appRes?.data?.data?.wp_mobile_dpboss_unused || walletRes?.data?.data?.admin_wp_dpboss || appRes?.data?.data?.wp_mobile || walletRes?.data?.data?.admin_wp || appRes?.data?.data?.mobile || walletRes?.data?.data?.admin_mobile || '';
        if (wp) setWpNumber(wp);
      }

      const walletAlert = walletRes?.data?.data?.alert_message;
      const appAlert = appRes?.data?.data?.alert_message;
      const msg = walletAlert || appAlert || '';
      if (msg) {
        setAlertMsg(msg);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 20000);

    const handleAppRefresh = () => {
      loadData();
    };
    window.addEventListener('app_refresh', handleAppRefresh);

    return () => {
      clearInterval(interval);
      window.removeEventListener('app_refresh', handleAppRefresh);
    };
  }, []);

  const cleanTimeToToday = (timeStr) => {
    if (!timeStr) return null;
    const clean = String(timeStr).trim().toLowerCase();
    const match = clean.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(am|pm)?$/);
    if (!match) return null;
    let hours = parseInt(match[1], 10);
    const minutes = parseInt(match[2], 10);
    const modifier = match[4];
    if (modifier === 'pm' && hours < 12) hours += 12;
    else if (modifier === 'am' && hours === 12) hours = 0;
    const d = new Date();
    d.setHours(hours, minutes, 0, 0);
    return d;
  };

  const isMarketOpen = (g) => {
    try {
      if (!g) return false;
      if (g.is_running !== undefined) {
        return !!g.is_running;
      }
      if (g.game_status !== undefined && String(g.game_status) === '0') {
        return false;
      }

      const now = new Date();
      const closeTime = cleanTimeToToday(g.close_time);
      if (!closeTime) return false;

      const openTime = cleanTimeToToday(g.open_time);
      if (openTime && closeTime.getTime() <= openTime.getTime()) {
        if (now.getTime() >= openTime.getTime()) {
          closeTime.setDate(closeTime.getDate() + 1);
        } else if (now.getTime() <= closeTime.getTime()) {
          // overnight session past midnight
        } else {
          closeTime.setDate(closeTime.getDate() + 1);
        }
      }

      return now.getTime() <= closeTime.getTime();
    } catch (e) {
      return false;
    }
  };

  const sortedGames = useMemo(() => {
    let list = [...games];

    if (marketFilter === 'open') {
      list = list.filter(g => isMarketOpen(g));
    } else if (marketFilter === 'closed') {
      list = list.filter(g => !isMarketOpen(g));
    }

    return list.sort((a, b) => {
      if (sortBy === 'open_first') {
        const openA = isMarketOpen(a) ? 1 : 0;
        const openB = isMarketOpen(b) ? 1 : 0;
        if (openA !== openB) return openB - openA;
        return compareMarketTimes(a, b);
      }
      if (sortBy === 'time_desc') {
        return compareMarketTimes(b, a);
      }
      if (sortBy === 'name_asc') {
        return (a.games_name || '').localeCompare(b.games_name || '');
      }
      // Default: 'time_asc' - Market Time (Earliest Open to Latest)
      return compareMarketTimes(a, b);
    });
  }, [games, sortBy, marketFilter]);

  return (
    <div style={{ width: '100%', maxWidth: '1080px', margin: '0 auto', padding: '16px 14px 32px', boxSizing: 'border-box', overflowX: 'hidden' }}>
      {/* Welcome Toast Notification on New User Registration */}
      {welcomeToast && (
        <div style={{
          backgroundColor: '#065f46',
          border: '1px solid #10b981',
          color: '#ffffff',
          borderRadius: '14px',
          padding: '12px 18px',
          marginBottom: '16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          boxShadow: '0 6px 20px rgba(16, 185, 129, 0.35)',
          animation: 'fadeIn 0.3s ease'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Sparkles size={18} style={{ color: '#34d399', flexShrink: 0 }} />
            <span style={{ fontSize: '0.92rem', fontWeight: '600' }}>{welcomeToast}</span>
          </div>
          <button
            onClick={() => setWelcomeToast(null)}
            style={{
              background: 'none',
              border: 'none',
              color: 'rgba(255, 255, 255, 0.8)',
              fontSize: '1.3rem',
              cursor: 'pointer',
              lineHeight: 1,
              padding: '0 4px'
            }}
            title="Dismiss"
          >
            &times;
          </button>
        </div>
      )}

      {/* Marquee Notice Banner */}
      {alertMsg && (
        <div style={{
          backgroundColor: '#ffffff',
          borderRadius: '16px',
          padding: '10px 16px',
          marginBottom: '20px',
          border: '1px solid #e2e8f0',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          boxShadow: '0 4px 16px rgba(0, 30, 80, 0.06)',
          overflow: 'hidden'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            backgroundColor: '#EB008B',
            padding: '6px 12px',
            borderRadius: '50px',
            flexShrink: 0
          }}>
            <Megaphone size={16} style={{ color: '#ffffff' }} />
            <span style={{ fontSize: '0.75rem', fontWeight: '800', color: '#ffffff', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              NOTICE
            </span>
          </div>

          <marquee style={{ color: '#1e293b', fontWeight: '600', fontSize: '0.92rem', verticalAlign: 'middle' }}>
            <span style={{ color: '#ff7607', fontWeight: '800', marginRight: '8px' }}>★</span>
            {alertMsg}
          </marquee>
        </div>
      )}

      {/* Quick Action Colored Cards Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(125px, 1fr))',
        gap: '10px',
        width: '100%',
        marginBottom: '20px'
      }}>
        <Link
          to="/add-fund"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '9px',
            padding: '14px 14px',
            borderRadius: '14px',
            background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
            color: '#ffffff',
            fontSize: '0.9rem',
            fontWeight: '800',
            textDecoration: 'none',
            boxShadow: '0 6px 16px rgba(5, 150, 105, 0.28)',
            transition: 'transform 0.2s ease'
          }}
        >
          <PlusCircle size={20} style={{ color: '#ffffff', flexShrink: 0 }} />
          <span>Add Points</span>
        </Link>

        <Link
          to="/withdraw"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '9px',
            padding: '14px 14px',
            borderRadius: '14px',
            background: 'linear-gradient(135deg, #EB008B 0%, #C4006B 100%)',
            color: '#ffffff',
            fontSize: '0.9rem',
            fontWeight: '800',
            textDecoration: 'none',
            boxShadow: '0 6px 16px rgba(235, 0, 139, 0.28)',
            transition: 'transform 0.2s ease'
          }}
        >
          <ArrowUpRight size={20} style={{ color: '#ffffff', flexShrink: 0 }} />
          <span>Withdraw</span>
        </Link>

        <Link
          to="/win-history"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '9px',
            padding: '14px 14px',
            borderRadius: '14px',
            background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
            color: '#ffffff',
            fontSize: '0.9rem',
            fontWeight: '800',
            textDecoration: 'none',
            boxShadow: '0 6px 16px rgba(217, 119, 6, 0.28)',
            transition: 'transform 0.2s ease'
          }}
        >
          <Trophy size={20} style={{ color: '#ffffff', flexShrink: 0 }} />
          <span>Win History</span>
        </Link>

        <a
          href={String(wpNumber || '').replace(/\D/g, '') ? `https://wa.me/${String(wpNumber || '').replace(/\D/g, '')}?text=${encodeURIComponent('Hello DPBoss 567 Support, I need assistance.')}` : '/support'}
          target={String(wpNumber || '').replace(/\D/g, '') ? '_blank' : undefined}
          rel={String(wpNumber || '').replace(/\D/g, '') ? 'noopener noreferrer' : undefined}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '9px',
            padding: '14px 14px',
            borderRadius: '14px',
            background: 'linear-gradient(135deg, #25D366 0%, #128C7E 100%)',
            color: '#ffffff',
            fontSize: '0.9rem',
            fontWeight: '800',
            textDecoration: 'none',
            boxShadow: '0 6px 16px rgba(18, 140, 126, 0.28)',
            transition: 'transform 0.2s ease'
          }}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="#ffffff" style={{ flexShrink: 0 }}>
            <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91C2.13 13.66 2.59 15.36 3.45 16.86L2.05 22L7.3 20.62C8.75 21.41 10.38 21.83 12.04 21.83C17.5 21.83 21.95 17.38 21.95 11.92C21.95 9.27 20.92 6.78 19.05 4.91C17.18 3.03 14.69 2 12.04 2M12.05 3.67C14.25 3.67 16.31 4.53 17.87 6.09C19.42 7.65 20.28 9.72 20.28 11.92C20.28 16.46 16.58 20.15 12.04 20.15C10.56 20.15 9.11 19.76 7.85 19L7.55 18.83L4.43 19.65L5.26 16.61L5.06 16.29C4.24 15 3.8 13.47 3.8 11.91C3.81 7.37 7.5 3.67 12.05 3.67M9.11 7.03C8.92 7.03 8.61 7.1 8.36 7.37C8.11 7.64 7.41 8.3 7.41 9.64C7.41 10.98 8.39 12.27 8.52 12.45C8.66 12.63 10.43 15.36 13.15 16.53C13.79 16.81 14.3 16.98 14.69 17.11C15.34 17.31 15.93 17.29 16.4 17.22C16.92 17.14 18 16.56 18.23 15.91C18.46 15.26 18.46 14.7 18.39 14.59C18.32 14.47 18.13 14.41 17.85 14.27C17.57 14.13 16.2 13.45 15.94 13.36C15.69 13.27 15.5 13.22 15.32 13.5C15.13 13.77 14.6 14.41 14.44 14.59C14.28 14.78 14.12 14.8 13.84 14.66C13.56 14.53 12.67 14.23 11.62 13.29C10.79 12.55 10.23 11.64 10.07 11.36C9.91 11.09 10.05 10.93 10.2 10.79C10.32 10.67 10.48 10.46 10.62 10.3C10.76 10.13 10.8 10.02 10.89 9.83C10.99 9.65 10.94 9.48 10.87 9.35C10.8 9.21 10.24 7.84 10.01 7.28C9.78 6.74 9.55 6.81 9.38 6.81C9.22 6.81 9.03 6.8 8.85 6.8L9.11 7.03Z" />
          </svg>
          <span>WhatsApp</span>
        </a>
      </div>



      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px 20px', color: '#64748B' }}>
          <div className="spinner" style={{ margin: '0 auto 16px', borderTopColor: '#EB008B' }} />
          <span style={{ fontWeight: '600' }}>Loading live markets...</span>
        </div>
      ) : sortedGames.length === 0 ? (
        <div className="card-glass-v2" style={{ textAlign: 'center', padding: '40px 20px', color: '#64748B' }}>
          {marketFilter === 'open' ? (
            <div>
              <p style={{ margin: '0 0 10px', fontSize: '0.95rem', fontWeight: '600' }}>No open markets available right now.</p>
              <button
                type="button"
                onClick={() => setMarketFilter('all')}
                style={{
                  background: '#EEF2FF',
                  border: '1px solid #EB008B',
                  color: '#EB008B',
                  borderRadius: '8px',
                  padding: '6px 16px',
                  fontSize: '0.82rem',
                  fontWeight: '700',
                  cursor: 'pointer'
                }}
              >
                View All Markets
              </button>
            </div>
          ) : (
            <span style={{ fontWeight: '600' }}>No active games found for today.</span>
          )}
        </div>
      ) : (
        <div className="markets-grid-v2">
          {sortedGames.map((g) => {
            const open = isMarketOpen(g);
            return (
              <div
                key={g.id || g.games_name}
                className="game-card-v2"
                style={{ padding: '12px 14px', borderRadius: '16px' }}
              >
                {/* Top Row: Game Name & Status Badge */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <h4 style={{
                    color: '#0f172a',
                    fontSize: '1rem',
                    fontWeight: '800',
                    margin: 0,
                    letterSpacing: '0.02em',
                    textTransform: 'uppercase'
                  }}>
                    {g.games_name}
                  </h4>
                  <span className={open ? 'badge-open-v2' : 'badge-closed-v2'} style={{ fontSize: '0.68rem', padding: '3px 8px' }}>
                    {open ? '● Open' : '✕ Closed'}
                  </span>
                </div>

                {/* Middle Row: Result & Timings (Combined Compact Box) */}
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  backgroundColor: '#FDF3DC',
                  borderRadius: '10px',
                  padding: '8px 12px',
                  marginBottom: '10px',
                  border: '1px solid #e2e8f0'
                }}>
                  {/* Left: Result */}
                  <div>
                    <span style={{ fontSize: '0.64rem', color: '#64748b', textTransform: 'uppercase', fontWeight: '600', display: 'block', lineHeight: 1 }}>
                      Result
                    </span>
                    <span style={{
                      fontSize: '1.15rem',
                      fontWeight: '800',
                      color: '#EB008B',
                      letterSpacing: '1.5px',
                      fontFamily: 'monospace',
                      marginTop: '2px',
                      display: 'inline-block'
                    }}>
                      {g.open_pana || '***'}-{(g.open_digit || '*') + (g.close_digit || '*')}-{g.close_pana || '***'}
                    </span>
                  </div>

                  {/* Right: Timings */}
                  <div style={{ textAlign: 'right', fontSize: '0.74rem' }}>
                    <div style={{ color: '#334155' }}>
                      <span style={{ color: '#94a3b8', fontSize: '0.64rem', fontWeight: '600', marginRight: '4px' }}>OPEN:</span>
                      <strong>{g.open_time}</strong>
                    </div>
                    <div style={{ color: '#EB008B', marginTop: '2px' }}>
                      <span style={{ color: '#94a3b8', fontSize: '0.64rem', fontWeight: '600', marginRight: '4px' }}>CLOSE:</span>
                      <strong>{g.close_time}</strong>
                    </div>
                  </div>
                </div>

                {/* Bottom Row: Chart Link & Play Action */}
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <Link
                    to={`/chart?game=${encodeURIComponent(g.games_name)}`}
                    style={{
                      color: '#EB008B',
                      fontSize: '0.8rem',
                      fontWeight: '700',
                      textDecoration: 'none',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                  >
                    <BarChart3 size={14} style={{ color: '#EB008B' }} />
                    <span>Chart</span>
                  </Link>

                  {open ? (
                    <button
                      type="button"
                      onClick={() => navigate(`/game-types?game=${encodeURIComponent(g.games_name)}&openTime=${encodeURIComponent(g.open_time || '')}&closeTime=${encodeURIComponent(g.close_time || '')}`)}
                      style={{
                        background: '#EB008B',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '50px',
                        padding: '6px 16px',
                        fontWeight: '800',
                        fontSize: '0.82rem',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        boxShadow: '0 3px 10px rgba(235, 0, 139, 0.3)',
                        transition: 'all 0.2s ease'
                      }}
                    >
                      <Play size={14} fill="#ffffff" />
                      <span>Play Now</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled
                      style={{
                        backgroundColor: '#f1f5f9',
                        color: '#94a3b8',
                        border: 'none',
                        borderRadius: '50px',
                        padding: '6px 14px',
                        fontWeight: '600',
                        fontSize: '0.78rem',
                        cursor: 'not-allowed'
                      }}
                    >
                      Closed
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Dashboard;
