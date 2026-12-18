const crypto = require('crypto');
const db = require('../config/db');
const { ensureResultApiUserTable } = require('../utils/userTable');

const TOKEN_SECRET = process.env.RESULT_API_TOKEN_SECRET || process.env.JWT_SECRET || 'result-api-provider-secret-2026';

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  const [salt, originalHex] = String(storedHash || '').split(':');
  if (!salt || !originalHex) return false;
  const derived = crypto.scryptSync(String(password), salt, 64);
  const original = Buffer.from(originalHex, 'hex');
  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}

function signSessionToken(payload) {
  const data = Buffer.from(JSON.stringify({ ...payload, iat: Date.now() })).toString('base64url');
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function verifySessionToken(token) {
  const [data, sig] = String(token || '').split('.');
  if (!data || !sig) return null;
  const expected = crypto.createHmac('sha256', TOKEN_SECRET).update(data).digest('base64url');
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    return JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
  } catch (e) {
    return null;
  }
}

function formatUserResponse(user) {
  const now = new Date();
  const expiresAt = new Date(user.expires_at);
  const diffMs = expiresAt.getTime() - now.getTime();
  const isExpired = diffMs <= 0 || user.plan_status === 'expired';
  const daysRemaining = isExpired ? 0 : Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    api_key: user.api_key,
    plan_name: user.plan_name,
    plan_status: isExpired ? 'expired' : 'active',
    is_expired: isExpired,
    days_remaining: daysRemaining,
    expires_at: expiresAt.toISOString(),
    requests_count: Number(user.requests_count) || 0,
    last_used_at: user.last_used_at || null,
    created_at: user.created_at
  };
}

function getBearerUserId(req) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const payload = verifySessionToken(token);
  return payload?.id || null;
}

exports.register = async (req, res) => {
  try {
    await ensureResultApiUserTable();
    const { name, email, phone, password } = req.body || {};

    if (!name || !email || !password) {
      return res.status(400).json({ success: '0', msg: 'Name, email, and password are required.' });
    }
    const cleanEmail = String(email).trim().toLowerCase();
    const cleanName = String(name).trim();
    const cleanPhone = String(phone || '').trim();

    if (String(password).length < 6) {
      return res.status(400).json({ success: '0', msg: 'Password must be at least 6 characters.' });
    }

    const [existing] = await db.query('SELECT id FROM ResultApiUser WHERE email = ? LIMIT 1', [cleanEmail]);
    if (existing.length > 0) {
      return res.status(409).json({ success: '0', msg: 'Email is already registered. Please login.' });
    }

    const apiKey = `rapi_${crypto.randomBytes(20).toString('hex')}`;
    const passwordHash = hashPassword(password);
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 1 Month (30 days) free trial

    const [result] = await db.query(
      `INSERT INTO ResultApiUser (name, email, phone, password_hash, api_key, plan_name, plan_status, expires_at)
       VALUES (?, ?, ?, ?, ?, '1 Month Free Trial', 'active', ?)`,
      [cleanName, cleanEmail, cleanPhone, passwordHash, apiKey, expiresAt]
    );

    const [rows] = await db.query('SELECT * FROM ResultApiUser WHERE id = ? LIMIT 1', [result.insertId]);
    const user = formatUserResponse(rows[0]);
    const token = signSessionToken({ id: user.id, email: user.email });

    return res.status(201).json({
      success: '1',
      msg: 'Account created! Your 1-Month Free API Key is ready.',
      token,
      user
    });
  } catch (err) {
    console.error('[ResultApi Register Error]:', err);
    return res.status(500).json({ success: '0', msg: 'Registration failed.', error: err.message });
  }
};

exports.login = async (req, res) => {
  try {
    await ensureResultApiUserTable();
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ success: '0', msg: 'Email and password are required.' });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const [rows] = await db.query('SELECT * FROM ResultApiUser WHERE email = ? LIMIT 1', [cleanEmail]);
    if (rows.length === 0) {
      return res.status(401).json({ success: '0', msg: 'Invalid email or password.' });
    }

    const userRow = rows[0];
    if (!verifyPassword(password, userRow.password_hash)) {
      return res.status(401).json({ success: '0', msg: 'Invalid email or password.' });
    }

    const user = formatUserResponse(userRow);
    if (user.is_expired && userRow.plan_status !== 'expired') {
      await db.query("UPDATE ResultApiUser SET plan_status = 'expired' WHERE id = ?", [userRow.id]).catch(() => {});
    }

    const token = signSessionToken({ id: user.id, email: user.email });
    return res.json({
      success: '1',
      msg: 'Login successful.',
      token,
      user
    });
  } catch (err) {
    console.error('[ResultApi Login Error]:', err);
    return res.status(500).json({ success: '0', msg: 'Login failed.', error: err.message });
  }
};

exports.getProfile = async (req, res) => {
  try {
    await ensureResultApiUserTable();
    const userId = getBearerUserId(req);
    if (!userId) {
      return res.status(401).json({ success: '0', msg: 'Unauthorized. Please login.' });
    }

    const [rows] = await db.query('SELECT * FROM ResultApiUser WHERE id = ? LIMIT 1', [userId]);
    if (rows.length === 0) {
      return res.status(404).json({ success: '0', msg: 'User not found.' });
    }

    const user = formatUserResponse(rows[0]);
    if (user.is_expired && rows[0].plan_status !== 'expired') {
      await db.query("UPDATE ResultApiUser SET plan_status = 'expired' WHERE id = ?", [userId]).catch(() => {});
    }

    return res.json({ success: '1', user });
  } catch (err) {
    return res.status(500).json({ success: '0', msg: 'Failed to load profile.', error: err.message });
  }
};

exports.regenerateApiKey = async (req, res) => {
  try {
    await ensureResultApiUserTable();
    const userId = getBearerUserId(req);
    if (!userId) {
      return res.status(401).json({ success: '0', msg: 'Unauthorized. Please login.' });
    }

    const newKey = `rapi_${crypto.randomBytes(20).toString('hex')}`;
    await db.query('UPDATE ResultApiUser SET api_key = ? WHERE id = ?', [newKey, userId]);
    const [rows] = await db.query('SELECT * FROM ResultApiUser WHERE id = ? LIMIT 1', [userId]);

    return res.json({
      success: '1',
      msg: 'API Key regenerated successfully.',
      user: formatUserResponse(rows[0])
    });
  } catch (err) {
    return res.status(500).json({ success: '0', msg: 'Failed to regenerate API key.', error: err.message });
  }
};
