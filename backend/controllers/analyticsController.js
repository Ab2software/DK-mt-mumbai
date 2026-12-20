const db = require('../config/db');

let analyticsTableReady = false;

const WEBSITES = [
  { key: 'bharat_matka', name: 'Bharat Matka' },
  { key: 'sara567', name: 'Sara 567' },
  { key: 'dpboss', name: 'DPBoss 567' },
  { key: 'result_api', name: 'Result API Website' }
];

function normalizeWebsiteKey(raw) {
  const s = String(raw || '').toLowerCase().trim();
  if (s === 'sara567' || s.includes('sara')) return 'sara567';
  if (s === 'dpboss' || s === 'dpboss567' || s.includes('dpboss')) return 'dpboss';
  if (s === 'result_api' || s.includes('resultapi') || s.includes('result_api')) return 'result_api';
  if (s === 'bharat_matka' || s.includes('bharat')) return 'bharat_matka';
  return 'bharat_matka';
}

function normalizeEventType(raw) {
  const s = String(raw || '').toLowerCase().trim();
  if (['visit', 'download_click', 'app_install', 'register'].includes(s)) return s;
  return 'visit';
}

async function ensureAnalyticsTable() {
  if (analyticsTableReady) return;
  await db.query(`
    CREATE TABLE IF NOT EXISTS website_analytics (
      id INT AUTO_INCREMENT PRIMARY KEY,
      website_key VARCHAR(50) NOT NULL,
      event_type VARCHAR(40) NOT NULL,
      visitor_id VARCHAR(100) DEFAULT '',
      page_path VARCHAR(255) DEFAULT '/',
      referrer VARCHAR(255) DEFAULT '',
      user_agent VARCHAR(255) DEFAULT '',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_wa_site_event_date (website_key, event_type, created_at),
      INDEX idx_wa_created (created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);
  analyticsTableReady = true;
}

// Public: Track website visit, download click, app install, or registration
exports.trackEvent = async (req, res) => {
  try {
    await ensureAnalyticsTable();
    let payload = req.body;
    if (typeof payload === 'string') {
      try { payload = JSON.parse(payload); } catch (e) { payload = {}; }
    }
    payload = payload || {};

    const websiteKey = normalizeWebsiteKey(payload.website_key || req.query.website_key);
    const eventType = normalizeEventType(payload.event_type || req.query.event_type);
    const visitorId = String(payload.visitor_id || '').slice(0, 100);
    const pagePath = String(payload.page_path || '/').slice(0, 255);
    const referrer = String(payload.referrer || req.headers.referer || '').slice(0, 255);
    const userAgent = String(req.headers['user-agent'] || '').slice(0, 255);

    await db.query(
      `INSERT INTO website_analytics (website_key, event_type, visitor_id, page_path, referrer, user_agent)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [websiteKey, eventType, visitorId, pagePath, referrer, userAgent]
    );

    return res.json({ success: '1' });
  } catch (err) {
    console.error('[Analytics Track Error]:', err.message);
    return res.status(500).json({ success: '0', error: err.message });
  }
};

// Admin: Get Website Traffic, Download Clicks, App Installs & Registrations Analytics
exports.getAdminAnalytics = async (req, res) => {
  try {
    await ensureAnalyticsTable();

    const rawWebsite = String(req.query.website || 'all').toLowerCase().trim();
    const websiteFilter = rawWebsite === 'all' ? 'all' : normalizeWebsiteKey(rawWebsite);

    const rawPeriod = String(req.query.period || 'daily').toLowerCase().trim();
    const period = ['daily', 'weekly', 'monthly', 'yearly'].includes(rawPeriod) ? rawPeriod : 'daily';

    let intervalSql = 'INTERVAL 30 DAY';
    let groupExpr = "DATE_FORMAT(created_at, '%Y-%m-%d')";
    let userGroupExpr = "DATE_FORMAT(COALESCE(STR_TO_DATE(SUBSTRING(date, 1, 10), '%Y-%m-%d'), CURDATE()), '%Y-%m-%d')";
    let userDateCond = "STR_TO_DATE(SUBSTRING(date, 1, 10), '%Y-%m-%d') >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)";

    if (period === 'weekly') {
      intervalSql = 'INTERVAL 84 DAY';
      groupExpr = "CONCAT(YEAR(created_at), '-W', LPAD(WEEK(created_at, 1), 2, '0'))";
      userGroupExpr = "CONCAT(YEAR(STR_TO_DATE(SUBSTRING(date, 1, 10), '%Y-%m-%d')), '-W', LPAD(WEEK(STR_TO_DATE(SUBSTRING(date, 1, 10), '%Y-%m-%d'), 1), 2, '0'))";
      userDateCond = "STR_TO_DATE(SUBSTRING(date, 1, 10), '%Y-%m-%d') >= DATE_SUB(CURDATE(), INTERVAL 84 DAY)";
    } else if (period === 'monthly') {
      intervalSql = 'INTERVAL 12 MONTH';
      groupExpr = "DATE_FORMAT(created_at, '%Y-%m')";
      userGroupExpr = "DATE_FORMAT(STR_TO_DATE(SUBSTRING(date, 1, 10), '%Y-%m-%d'), '%Y-%m')";
      userDateCond = "STR_TO_DATE(SUBSTRING(date, 1, 10), '%Y-%m-%d') >= DATE_SUB(CURDATE(), INTERVAL 12 MONTH)";
    } else if (period === 'yearly') {
      intervalSql = 'INTERVAL 5 YEAR';
      groupExpr = "CAST(YEAR(created_at) AS CHAR)";
      userGroupExpr = "CAST(YEAR(STR_TO_DATE(SUBSTRING(date, 1, 10), '%Y-%m-%d')) AS CHAR)";
      userDateCond = "STR_TO_DATE(SUBSTRING(date, 1, 10), '%Y-%m-%d') >= DATE_SUB(CURDATE(), INTERVAL 5 YEAR)";
    }

    const whereSite = websiteFilter === 'all' ? '' : ' AND website_key = ?';
    const siteParams = websiteFilter === 'all' ? [] : [websiteFilter];

    // 1. Summary from website_analytics
    const [summaryRows] = await db.query(
      `SELECT
        SUM(CASE WHEN event_type = 'visit' THEN 1 ELSE 0 END) AS visits,
        COUNT(DISTINCT CASE WHEN event_type = 'visit' AND visitor_id <> '' THEN visitor_id ELSE NULL END) AS unique_visitors,
        SUM(CASE WHEN event_type = 'download_click' THEN 1 ELSE 0 END) AS download_clicks,
        SUM(CASE WHEN event_type = 'app_install' THEN 1 ELSE 0 END) AS app_installs,
        SUM(CASE WHEN event_type = 'register' THEN 1 ELSE 0 END) AS tracked_registrations
       FROM website_analytics
       WHERE created_at >= DATE_SUB(NOW(), ${intervalSql})${whereSite}`,
      siteParams
    );

    const sumRow = summaryRows[0] || {};

    // 2. Timeline from website_analytics
    const [timelineRows] = await db.query(
      `SELECT
        ${groupExpr} AS label,
        SUM(CASE WHEN event_type = 'visit' THEN 1 ELSE 0 END) AS visits,
        SUM(CASE WHEN event_type = 'download_click' THEN 1 ELSE 0 END) AS download_clicks,
        SUM(CASE WHEN event_type = 'app_install' THEN 1 ELSE 0 END) AS app_installs,
        SUM(CASE WHEN event_type = 'register' THEN 1 ELSE 0 END) AS registrations
       FROM website_analytics
       WHERE created_at >= DATE_SUB(NOW(), ${intervalSql})${whereSite}
       GROUP BY label
       ORDER BY label ASC`,
      siteParams
    );

    // 3. Per-website breakdown from website_analytics
    const [siteBreakdownRows] = await db.query(
      `SELECT
        website_key,
        SUM(CASE WHEN event_type = 'visit' THEN 1 ELSE 0 END) AS visits,
        COUNT(DISTINCT CASE WHEN event_type = 'visit' AND visitor_id <> '' THEN visitor_id ELSE NULL END) AS unique_visitors,
        SUM(CASE WHEN event_type = 'download_click' THEN 1 ELSE 0 END) AS download_clicks,
        SUM(CASE WHEN event_type = 'app_install' THEN 1 ELSE 0 END) AS app_installs,
        SUM(CASE WHEN event_type = 'register' THEN 1 ELSE 0 END) AS tracked_registrations
       FROM website_analytics
       WHERE created_at >= DATE_SUB(NOW(), ${intervalSql})
       GROUP BY website_key`
    );

    // 4. Real user registrations from user_info & ResultApiUser for accurate registration counts
    const dbRegBySite = { bharat_matka: 0, sara567: 0, dpboss: 0, result_api: 0 };
    const dbRegTimeline = {};

    try {
      const [userRows] = await db.query(
        `SELECT website_name, ${userGroupExpr} AS label, COUNT(*) AS cnt
         FROM user_info
         WHERE ${userDateCond}
         GROUP BY website_name, label`
      );
      userRows.forEach(r => {
        const key = normalizeWebsiteKey(r.website_name || 'bharat_matka');
        const cnt = Number(r.cnt) || 0;
        dbRegBySite[key] = (dbRegBySite[key] || 0) + cnt;
        if (websiteFilter === 'all' || websiteFilter === key) {
          dbRegTimeline[r.label] = (dbRegTimeline[r.label] || 0) + cnt;
        }
      });
    } catch (e) {}

    try {
      const [apiUserRows] = await db.query(
        `SELECT ${groupExpr} AS label, COUNT(*) AS cnt
         FROM ResultApiUser
         WHERE created_at >= DATE_SUB(NOW(), ${intervalSql})
         GROUP BY label`
      );
      apiUserRows.forEach(r => {
        const cnt = Number(r.cnt) || 0;
        dbRegBySite.result_api += cnt;
        if (websiteFilter === 'all' || websiteFilter === 'result_api') {
          dbRegTimeline[r.label] = (dbRegTimeline[r.label] || 0) + cnt;
        }
      });
    } catch (e) {}

    // Merge timeline
    const timelineMap = {};
    timelineRows.forEach(r => {
      if (!r.label) return;
      timelineMap[r.label] = {
        label: r.label,
        visits: Number(r.visits) || 0,
        download_clicks: Number(r.download_clicks) || 0,
        app_installs: Number(r.app_installs) || 0,
        registrations: Math.max(Number(r.registrations) || 0, dbRegTimeline[r.label] || 0)
      };
    });
    Object.keys(dbRegTimeline).forEach(lbl => {
      if (lbl && !timelineMap[lbl]) {
        timelineMap[lbl] = {
          label: lbl,
          visits: 0,
          download_clicks: 0,
          app_installs: 0,
          registrations: dbRegTimeline[lbl]
        };
      }
    });

    const timeline = Object.values(timelineMap).sort((a, b) => String(a.label).localeCompare(String(b.label)));

    const byWebsiteMap = {};
    siteBreakdownRows.forEach(r => { byWebsiteMap[r.website_key] = r; });

    const by_website = WEBSITES.map(w => {
      const row = byWebsiteMap[w.key] || {};
      const trackedReg = Number(row.tracked_registrations) || 0;
      const dbReg = dbRegBySite[w.key] || 0;
      return {
        website_key: w.key,
        website_name: w.name,
        visits: Number(row.visits) || 0,
        unique_visitors: Number(row.unique_visitors) || 0,
        download_clicks: Number(row.download_clicks) || 0,
        app_installs: Number(row.app_installs) || 0,
        registrations: Math.max(trackedReg, dbReg)
      };
    });

    const totalDbReg = websiteFilter === 'all'
      ? Object.values(dbRegBySite).reduce((a, b) => a + b, 0)
      : (dbRegBySite[websiteFilter] || 0);

    return res.json({
      success: '1',
      website: websiteFilter,
      period,
      summary: {
        visits: Number(sumRow.visits) || 0,
        unique_visitors: Number(sumRow.unique_visitors) || 0,
        download_clicks: Number(sumRow.download_clicks) || 0,
        app_installs: Number(sumRow.app_installs) || 0,
        registrations: Math.max(Number(sumRow.tracked_registrations) || 0, totalDbReg)
      },
      timeline,
      by_website
    });
  } catch (err) {
    console.error('[Admin Analytics Error]:', err);
    return res.status(500).json({ success: '0', error: err.message });
  }
};

// Admin: List all Result API Website registered users (ResultApiUser)
exports.getResultApiUsers = async (req, res) => {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS ResultApiUser (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(120) NOT NULL,
        email VARCHAR(180) NOT NULL UNIQUE,
        phone VARCHAR(30) NOT NULL DEFAULT '',
        password_hash VARCHAR(255) NOT NULL,
        api_key VARCHAR(128) NOT NULL UNIQUE,
        plan_name VARCHAR(80) NOT NULL DEFAULT 'Free API',
        plan_status VARCHAR(30) NOT NULL DEFAULT 'active',
        expires_at DATETIME NOT NULL,
        requests_count INT NOT NULL DEFAULT 0,
        last_used_at DATETIME NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    const [rows] = await db.query(
      `SELECT id, name, email, phone, api_key, plan_name, plan_status, expires_at, requests_count, last_used_at, created_at
       FROM ResultApiUser
       ORDER BY id DESC`
    );

    return res.json({ success: '1', data: rows });
  } catch (err) {
    console.error('[Admin ResultApiUsers Error]:', err);
    return res.status(500).json({ success: '0', error: err.message });
  }
};

// Admin: Toggle Result API User status (active / expired)
exports.toggleResultApiUserStatus = async (req, res) => {
  try {
    const { id, status } = req.body || {};
    if (!id) return res.status(400).json({ success: '0', msg: 'User ID required' });
    const nextStatus = status === 'expired' ? 'expired' : 'active';
    await db.query('UPDATE ResultApiUser SET plan_status = ? WHERE id = ?', [nextStatus, id]);
    return res.json({ success: '1', msg: `User status updated to ${nextStatus}` });
  } catch (err) {
    return res.status(500).json({ success: '0', error: err.message });
  }
};
