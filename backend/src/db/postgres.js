import pg from 'pg';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const { Pool } = pg;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATABASE_URL = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/eventsphere';

class PostgresManager {
  constructor() {
    this.pool = null;
    this.isConnected = false;
  }

  async init() {
    try {
      const isLocal = DATABASE_URL.includes('localhost') || DATABASE_URL.includes('127.0.0.1');
      this.pool = new Pool({
        connectionString: DATABASE_URL,
        connectionTimeoutMillis: 3000,
        idleTimeoutMillis: 10000,
        ssl: process.env.DATABASE_SSL === 'true' || !isLocal ? { rejectUnauthorized: false } : false
      });

      // Quick probe
      const client = await this.pool.connect();
      const res = await client.query('SELECT current_database(), current_user, version()');
      client.release();

      this.isConnected = true;
      console.log(`[Database: PostgreSQL] Connected to '${res.rows[0].current_database}' as user '${res.rows[0].current_user}'`);

      // Run Schema Migrations
      await this.runMigrations();
      return true;
    } catch (err) {
      this.isConnected = false;
      console.log(`[Database: PostgreSQL] Not detected (${err.message}).`);
      console.log(`[Database: Storage] Active engine: Embedded JSON/File-backed relational store (backend/data/database.json).`);
      console.log(`[Database: Note] User data is stored persistently on disk. To connect PostgreSQL, set DATABASE_URL in backend/.env.`);
      return false;
    }
  }

  async runMigrations() {
    if (!this.isConnected) return;
    try {
      const schemaPath = path.join(__dirname, 'schema.sql');
      const sql = fs.readFileSync(schemaPath, 'utf-8');
      await this.pool.query(sql);
      console.log('[Database: PostgreSQL] Schema migrations applied successfully.');
    } catch (err) {
      console.error('[Database: PostgreSQL] Schema migration error:', err.message);
    }
  }

  async query(text, params) {
    if (!this.isConnected) {
      throw new Error('PostgreSQL is not connected');
    }
    return this.pool.query(text, params);
  }

  async close() {
    if (this.pool) {
      await this.pool.end();
      this.isConnected = false;
    }
  }
}

export const postgres = new PostgresManager();
export default postgres;

