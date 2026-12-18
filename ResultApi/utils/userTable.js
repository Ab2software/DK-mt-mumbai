const db = require('../config/db');

let tableInitialized = false;

async function ensureResultApiUserTable() {
  if (tableInitialized) return;
  await db.query(`
    CREATE TABLE IF NOT EXISTS ResultApiUser (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(120) NOT NULL,
      email VARCHAR(180) NOT NULL UNIQUE,
      phone VARCHAR(30) NOT NULL DEFAULT '',
      password_hash VARCHAR(255) NOT NULL,
      api_key VARCHAR(128) NOT NULL UNIQUE,
      plan_name VARCHAR(80) NOT NULL DEFAULT '1 Month Free Trial',
      plan_status VARCHAR(30) NOT NULL DEFAULT 'active',
      expires_at DATETIME NOT NULL,
      requests_count INT NOT NULL DEFAULT 0,
      last_used_at DATETIME NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);
  tableInitialized = true;
}

module.exports = { ensureResultApiUserTable };
