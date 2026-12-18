const db = require('../config/db');
const { ensureResultApiUserTable } = require('../utils/userTable');

module.exports = async function apiKeyAuth(req, res, next) {
  try {
    await ensureResultApiUserTable();

    let apiKey =
      req.headers['x-api-key'] ||
      req.query.api_key ||
      req.query.apikey ||
      '';

    if (!apiKey && req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      const bearer = req.headers.authorization.slice(7).trim();
      if (bearer.startsWith('rapi_')) {
        apiKey = bearer;
      }
    }

    apiKey = String(apiKey || '').trim();

    if (!apiKey) {
      return res.status(401).json({
        success: '0',
        code: 'API_KEY_REQUIRED',
        msg: 'API key is required. Pass x-api-key header or ?api_key=YOUR_KEY. Register for a free 1-month API key on the developer portal.'
      });
    }

    const [rows] = await db.query('SELECT * FROM ResultApiUser WHERE api_key = ? LIMIT 1', [apiKey]);
    if (!rows || rows.length === 0) {
      return res.status(401).json({
        success: '0',
        code: 'INVALID_API_KEY',
        msg: 'Invalid API key. Please check your key in the Developer Dashboard.'
      });
    }

    const user = rows[0];
    const now = new Date();
    const expiresAt = new Date(user.expires_at);

    if (expiresAt.getTime() <= now.getTime() || user.plan_status === 'expired') {
      if (user.plan_status !== 'expired') {
        await db.query("UPDATE ResultApiUser SET plan_status = 'expired' WHERE id = ?", [user.id]).catch(() => {});
      }
      return res.status(403).json({
        success: '0',
        code: 'PLAN_EXPIRED',
        msg: 'Your 1-month free API plan has expired. Please renew plan to continue calling the API.',
        expired_at: expiresAt.toISOString()
      });
    }

    // Track usage asynchronously
    db.query(
      'UPDATE ResultApiUser SET requests_count = requests_count + 1, last_used_at = NOW() WHERE id = ?',
      [user.id]
    ).catch(() => {});

    req.apiUser = user;
    return next();
  } catch (err) {
    console.error('[ResultApi Auth Middleware Error]:', err);
    return res.status(500).json({
      success: '0',
      msg: 'Failed to verify API key.',
      error: err.message
    });
  }
};
