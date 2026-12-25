const API_BASE = (() => {
  if (typeof window === 'undefined') return 'https://dk-mt-backend.onrender.com';
  const { hostname, port, origin } = window.location;
  if (port === '5002' || port === '5001') return origin;
  if (hostname === 'localhost' || hostname === '127.0.0.1') return 'http://localhost:5001';
  return 'https://dk-mt-backend.onrender.com';
})();

const RESULT_API_PREFIX = '/api/results';

const ENDPOINTS = [
  {
    id: 'today',
    title: "Today's All Market Results",
    path: '/today',
    desc: 'Fetch all active markets with open/close timings, betting status, and today declared open/close/jodi results.',
    pathParams: [],
    queryParams: [
      { key: 'game_name', value: '', desc: 'Optional: filter by market name (e.g. KALYAN)' }
    ]
  },
  {
    id: 'live',
    title: 'Live Declared Results',
    path: '/live',
    desc: 'Fetch only the markets whose results have been declared today.',
    pathParams: [],
    queryParams: []
  },
  {
    id: 'markets',
    title: 'Market Name List & Result Time',
    path: '/markets',
    desc: 'Fetch all registered markets with their open_time and close_time result schedule.',
    pathParams: [],
    queryParams: []
  },
  {
    id: 'all',
    title: 'All Declared Results (With Filters)',
    path: '/all',
    desc: 'Fetch historical declared results with date, market name, limit, and pagination filters.',
    pathParams: [],
    queryParams: [
      { key: 'date', value: '', desc: 'Optional: YYYY-MM-DD (e.g. 2026-12-17)' },
      { key: 'game_name', value: '', desc: 'Optional: Market name filter (e.g. KALYAN)' },
      { key: 'limit', value: '50', desc: 'Max records per page (default 50)' },
      { key: 'page', value: '1', desc: 'Page number (default 1)' }
    ]
  },
  {
    id: 'latest',
    title: 'Latest 20 Declared Results',
    path: '/latest',
    desc: 'Fetch the 20 most recently declared market results across all games.',
    pathParams: [],
    queryParams: []
  },
  {
    id: 'market',
    title: 'Specific Market Results',
    path: '/market/:gameName',
    desc: 'Fetch declared results for a specific market name.',
    pathParams: [
      { key: 'gameName', value: 'KALYAN', desc: 'Market name (e.g. KALYAN, SRIDEVI, MILAN DAY)' }
    ],
    queryParams: [
      { key: 'limit', value: '30', desc: 'Number of records to return' }
    ]
  },
  {
    id: 'date',
    title: 'Results By Date',
    path: '/date/:date',
    desc: 'Fetch all market results declared on a specific date.',
    pathParams: [
      { key: 'date', value: new Date().toISOString().slice(0, 10), desc: 'Date in YYYY-MM-DD format' }
    ],
    queryParams: []
  },
  {
    id: 'chart',
    title: 'Full Market Jodi & Panel Chart',
    path: '/chart/:gameName',
    desc: 'Fetch complete historical Jodi & Panna (Panel) chart data for a specific market.',
    pathParams: [
      { key: 'gameName', value: 'KALYAN', desc: 'Market name (e.g. KALYAN, MILAN NIGHT)' }
    ],
    queryParams: []
  }
];

let selectedEndpoint = ENDPOINTS[0];
let codeLang = 'curl';

const ANALYTICS_TRACK_URL = (() => {
  if (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
    return 'http://localhost:5001/api/analytics/track';
  }
  return 'https://dk-mt-backend.onrender.com/api/analytics/track';
})();

function trackResultApiEvent(eventType) {
  try {
    let vid = localStorage.getItem('_rapi_vid');
    if (!vid) {
      vid = 'v_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem('_rapi_vid', vid);
    }
    const payload = JSON.stringify({
      website_key: 'result_api',
      event_type: eventType,
      visitor_id: vid,
      page_path: window.location.pathname || '/',
      referrer: document.referrer || ''
    });
    if (navigator.sendBeacon) {
      navigator.sendBeacon(ANALYTICS_TRACK_URL, payload);
    } else {
      fetch(ANALYTICS_TRACK_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload, keepalive: true }).catch(() => {});
    }
  } catch (e) {}
}

document.addEventListener('DOMContentLoaded', () => {
  trackResultApiEvent('visit');
  const baseEl = document.getElementById('dashBaseUrl');
  if (baseEl) baseEl.textContent = `${API_BASE}${RESULT_API_PREFIX}`;
  renderEndpointList();
  selectEndpoint(ENDPOINTS[0].id);
  checkExistingSession();
});

function showAuthAlert(type, msg) {
  const el = document.getElementById('authAlert');
  if (!el) return;
  el.className = `alert ${type}`;
  el.textContent = msg;
}

function switchAuthTab(tab) {
  const regForm = document.getElementById('registerForm');
  const logForm = document.getElementById('loginForm');
  const regBtn = document.getElementById('tabRegisterBtn');
  const logBtn = document.getElementById('tabLoginBtn');
  document.getElementById('authAlert').className = 'alert';

  if (tab === 'register') {
    regForm.style.display = 'block';
    logForm.style.display = 'none';
    regBtn.classList.add('active');
    logBtn.classList.remove('active');
  } else {
    regForm.style.display = 'none';
    logForm.style.display = 'block';
    regBtn.classList.remove('active');
    logBtn.classList.add('active');
  }
}

async function handleRegister(e) {
  e.preventDefault();
  const btn = document.getElementById('regSubmitBtn');
  btn.disabled = true;
  try {
    const res = await fetch(`${API_BASE}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: document.getElementById('regName').value.trim(),
        email: document.getElementById('regEmail').value.trim(),
        phone: document.getElementById('regPhone').value.trim(),
        password: document.getElementById('regPassword').value
      })
    });
    const data = await res.json();
    if (data.success === '1') {
      trackResultApiEvent('register');
      localStorage.setItem('result_api_token', data.token);
      renderUserDashboard(data.user);
      showAuthAlert('success', data.msg || 'Registered!');
    } else {
      showAuthAlert('error', data.msg || 'Registration failed.');
    }
  } catch (err) {
    showAuthAlert('error', 'Cannot connect to ResultApi server on ' + API_BASE);
  } finally {
    btn.disabled = false;
  }
}

async function handleLogin(e) {
  e.preventDefault();
  const btn = document.getElementById('loginSubmitBtn');
  btn.disabled = true;
  try {
    const res = await fetch(`${API_BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: document.getElementById('loginEmail').value.trim(),
        password: document.getElementById('loginPassword').value
      })
    });
    const data = await res.json();
    if (data.success === '1') {
      trackResultApiEvent('register');
      localStorage.setItem('result_api_token', data.token);
      renderUserDashboard(data.user);
    } else {
      showAuthAlert('error', data.msg || 'Invalid credentials.');
    }
  } catch (err) {
    showAuthAlert('error', 'Cannot connect to ResultApi server on ' + API_BASE);
  } finally {
    btn.disabled = false;
  }
}

async function checkExistingSession() {
  const token = localStorage.getItem('result_api_token');
  if (!token) return;
  try {
    const res = await fetch(`${API_BASE}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const data = await res.json();
    if (data.success === '1' && data.user) {
      renderUserDashboard(data.user);
    } else {
      localStorage.removeItem('result_api_token');
    }
  } catch (e) {}
}

function renderUserDashboard(user) {
  document.getElementById('authHeroSection').style.display = 'none';
  document.getElementById('userDashboard').style.display = 'block';
  document.getElementById('topLogoutBtn').style.display = 'inline-flex';

  document.getElementById('dashUserName').textContent = user.name;
  document.getElementById('dashUserEmail').textContent = `${user.email}${user.phone ? ' • ' + user.phone : ''}`;
  document.getElementById('dashApiKey').textContent = user.api_key;
  document.getElementById('dashRequestsCount').textContent = user.requests_count ?? 0;

  const badge = document.getElementById('dashPlanBadge');
  const renewBanner = document.getElementById('dashRenewBanner');
  badge.className = 'status-badge status-active';
  badge.textContent = 'Free API • Active';
  document.getElementById('dashDaysRemaining').textContent = '100% Free API';
  document.getElementById('dashExpiresAt').textContent = 'Active';
  renewBanner.style.display = 'none';

  document.getElementById('pmHeaderApiKey').value = user.api_key;
  syncUrlAndCode();
}

function logoutUser() {
  localStorage.removeItem('result_api_token');
  document.getElementById('authHeroSection').style.display = 'grid';
  document.getElementById('userDashboard').style.display = 'none';
  document.getElementById('topLogoutBtn').style.display = 'none';
  document.getElementById('pmHeaderApiKey').value = '';
  syncUrlAndCode();
}

function copyApiKey() {
  const key = document.getElementById('dashApiKey').textContent;
  navigator.clipboard.writeText(key).then(() => {
    alert('API Key copied!');
  });
}

async function regenerateApiKey() {
  const token = localStorage.getItem('result_api_token');
  if (!token) return;
  if (!confirm('Regenerate API Key? Your old key will stop working immediately.')) return;
  const res = await fetch(`${API_BASE}/api/auth/regenerate-key`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` }
  });
  const data = await res.json();
  if (data.success === '1' && data.user) {
    renderUserDashboard(data.user);
  }
}

function renderEndpointList() {
  const list = document.getElementById('endpointList');
  list.innerHTML = ENDPOINTS.map(ep => `
    <button type="button" class="pm-endpoint-btn" id="ep-btn-${ep.id}" onclick="selectEndpoint('${ep.id}')">
      <span class="method-tag">GET</span>
      <div>
        <div style="font-weight:700; font-size:0.84rem;">${ep.title}</div>
        <div style="font-family:var(--mono); font-size:0.74rem; color:var(--muted);">${ep.path}</div>
      </div>
    </button>
  `).join('');
}

function selectEndpoint(id) {
  selectedEndpoint = ENDPOINTS.find(e => e.id === id) || ENDPOINTS[0];
  document.querySelectorAll('.pm-endpoint-btn').forEach(b => b.classList.remove('active'));
  const activeBtn = document.getElementById(`ep-btn-${selectedEndpoint.id}`);
  if (activeBtn) activeBtn.classList.add('active');

  document.getElementById('pmTitle').textContent = selectedEndpoint.title;
  document.getElementById('pmDesc').textContent = selectedEndpoint.desc;

  const tbody = document.getElementById('pmParamsBody');
  const allRows = [
    ...selectedEndpoint.pathParams.map(p => ({ ...p, kind: 'Path' })),
    ...selectedEndpoint.queryParams.map(q => ({ ...q, kind: 'Query' }))
  ];

  if (allRows.length === 0) {
    tbody.innerHTML = '<tr><td colspan="4" style="color:var(--muted);">No extra parameters required. Just pass <code>x-api-key</code> header.</td></tr>';
  } else {
    tbody.innerHTML = allRows.map(row => `
      <tr>
        <td><code>${row.key}</code></td>
        <td>${row.kind}</td>
        <td><input type="text" class="input" data-kind="${row.kind}" data-key="${row.key}" value="${row.value}" oninput="updateParamValue('${row.kind}', '${row.key}', this.value)"></td>
        <td style="color:var(--muted);">${row.desc}</td>
      </tr>
    `).join('');
  }

  syncUrlAndCode();
}

function updateParamValue(kind, key, val) {
  const list = kind === 'Path' ? selectedEndpoint.pathParams : selectedEndpoint.queryParams;
  const item = list.find(i => i.key === key);
  if (item) item.value = val;
  syncUrlAndCode();
}

function buildFinalUrl() {
  let finalPath = selectedEndpoint.path;
  selectedEndpoint.pathParams.forEach(p => {
    finalPath = finalPath.replace(`:${p.key}`, encodeURIComponent((p.value || '').trim() || p.key));
  });
  const qs = selectedEndpoint.queryParams
    .filter(q => String(q.value || '').trim() !== '')
    .map(q => `${encodeURIComponent(q.key)}=${encodeURIComponent(q.value.trim())}`)
    .join('&');
  return `${API_BASE}${RESULT_API_PREFIX}${finalPath}${qs ? '?' + qs : ''}`;
}

function syncUrlAndCode() {
  const url = buildFinalUrl();
  document.getElementById('pmUrlInput').value = url;
  const key = document.getElementById('pmHeaderApiKey').value.trim() || 'YOUR_API_KEY';

  let snippet = '';
  if (codeLang === 'curl') {
    snippet = `curl -X GET "${url}" \\\n  -H "x-api-key: ${key}"`;
  } else if (codeLang === 'fetch') {
    snippet = `fetch("${url}", {\n  headers: {\n    "x-api-key": "${key}"\n  }\n})\n  .then(res => res.json())\n  .then(data => console.log(data));`;
  } else {
    snippet = `const axios = require('axios');\n\naxios.get("${url}", {\n  headers: { "x-api-key": "${key}" }\n}).then(res => console.log(res.data));`;
  }
  document.getElementById('pmCodeSnippet').textContent = snippet;
}

function setCodeLang(lang) {
  codeLang = lang;
  syncUrlAndCode();
}

function switchPmTab(tab, btn) {
  document.querySelectorAll('.pm-tab').forEach(t => t.classList.remove('active'));
  btn.classList.add('active');
  document.getElementById('pmTabParams').style.display = tab === 'params' ? 'block' : 'none';
  document.getElementById('pmTabHeaders').style.display = tab === 'headers' ? 'block' : 'none';
  document.getElementById('pmTabCode').style.display = tab === 'code' ? 'block' : 'none';
}

async function sendPostmanRequest() {
  const url = buildFinalUrl();
  const apiKey = document.getElementById('pmHeaderApiKey').value.trim();
  const statusEl = document.getElementById('pmRespStatus');
  const outEl = document.getElementById('pmRespOutput');
  const btn = document.getElementById('pmSendBtn');

  btn.disabled = true;
  statusEl.textContent = 'Sending request...';
  const t0 = performance.now();

  try {
    const headers = {};
    if (apiKey) headers['x-api-key'] = apiKey;

    const res = await fetch(url, { headers });
    const ms = Math.round(performance.now() - t0);
    const data = await res.json();

    statusEl.textContent = `Status: ${res.status} ${res.statusText} • ${ms} ms`;
    outEl.textContent = JSON.stringify(data, null, 2);

    // Refresh dashboard request counter if logged in
    if (localStorage.getItem('result_api_token')) {
      checkExistingSession();
    }
  } catch (err) {
    statusEl.textContent = 'Network Error';
    outEl.textContent = JSON.stringify({
      error: 'Could not reach ' + url,
      details: err.message
    }, null, 2);
  } finally {
    btn.disabled = false;
  }
}
