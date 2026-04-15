const path = require('path');
const fs = require('fs');
require('dotenv').config();

// Since we are building an offline-first and fully local enterprise app,
// SQLite is often preferred, but PostgreSQL was explicitly requested.
// We fallback to local SQLite for immediate dev execution if PG isn't configured,
// but the architecture supports pure PG via config.
const dialect = (process.env.DB_DIALECT || 'sqlite').toLowerCase();
const storagePath = path.join(__dirname, '../../database/database.sqlite');

// Ensure database directory exists for SQLite
if (dialect === 'sqlite') {
  const dir = path.dirname(storagePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

let sequelize;

if (dialect === 'none') {
  console.log('[DB] SQL Database disabled via config (JSON only mode).');
  sequelize = {
    define: () => ({ sync: () => Promise.resolve() }),
    authenticate: () => Promise.reject(new Error('DB Disabled')),
    sync: () => Promise.resolve()
  };
} else {
  try {
    const { Sequelize } = require('sequelize');
    if (dialect === 'sqlite') {
    console.log(`[DB] Initializing SQLite at: ${storagePath}`);
    sequelize = new Sequelize({
      dialect: 'sqlite',
      storage: storagePath,
      logging: false
    });
  } else {
    console.log(`[DB] Initializing PostgreSQL at: ${process.env.DB_HOST || 'localhost'}`);
    sequelize = new Sequelize(
      process.env.DB_NAME || 'btsupport',
      process.env.DB_USER || 'postgres',
      process.env.DB_PASS || 'postgres',
      {
        host: process.env.DB_HOST || 'localhost',
        dialect: 'postgres',
        logging: false,
        pool: { max: 5, min: 0, acquire: 30000, idle: 10000 }
      }
    );
  }
} catch (err) {
  console.error('[DB] Failed to initialize Sequelize (likely native module mismatch). Falling back to Mock.');
  sequelize = {
    define: () => ({ sync: () => Promise.resolve() }),
    authenticate: () => Promise.reject(new Error('DB Disabled due to native error')),
    sync: () => Promise.resolve()
  };
  }
}

const connectDB = async () => {
  try {
    if (sequelize.authenticate) {
      await sequelize.authenticate();
      console.log(`[DB] Connected successfully via ${dialect}.`);
    }
  } catch (error) {
    console.warn('[DB] SQL Database not available (using JSON fallback). Error:', error.message);
  }
};

module.exports = { sequelize, connectDB };
