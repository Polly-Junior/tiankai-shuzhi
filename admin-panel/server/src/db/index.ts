import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const DB_PATH = path.resolve(__dirname, '../../data/tks-admin.db');
const dataDir = path.dirname(DB_PATH);
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      real_name TEXT NOT NULL,
      email TEXT, phone TEXT, avatar_url TEXT,
      role TEXT NOT NULL DEFAULT 'staff' CHECK(role IN ('super_admin','admin','manager','staff')),
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','disabled')),
      last_login_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      contact_person TEXT, phone TEXT, email TEXT, address TEXT, industry TEXT,
      level TEXT DEFAULT 'C' CHECK(level IN ('A','B','C','D')),
      source TEXT,
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','inactive','blacklist')),
      notes TEXT,
      created_by INTEGER REFERENCES users(id),
      created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS suppliers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      industry TEXT,
      contact_name TEXT, contact_phone TEXT, contact_email TEXT,
      address TEXT,
      annual_purchase_amount REAL DEFAULT 0,
      purchase_ratio REAL DEFAULT 0,
      cooperation_status TEXT NOT NULL DEFAULT '合作中' CHECK(cooperation_status IN ('未合作','意向合作','合作中','已合作','暂停合作')),
      notes TEXT,
      created_by INTEGER REFERENCES users(id),
      created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS contracts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      contract_no TEXT NOT NULL UNIQUE,
      customer_id INTEGER NOT NULL REFERENCES customers(id),
      supplier_id INTEGER REFERENCES suppliers(id),
      name TEXT NOT NULL,
      amount DECIMAL(15,2) NOT NULL,
      signed_date TEXT, start_date TEXT, end_date TEXT,
      status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','pending','active','completed','terminated')),
      payment_status TEXT NOT NULL DEFAULT 'unpaid' CHECK(payment_status IN ('unpaid','partial','paid')),
      attachment_url TEXT, notes TEXT,
      created_by INTEGER REFERENCES users(id),
      created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_no TEXT NOT NULL UNIQUE,
      contract_id INTEGER REFERENCES contracts(id),
      customer_id INTEGER NOT NULL REFERENCES customers(id),
      name TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('ai_evaluation','data_security','data_processing','bug_testing','custom')),
      manager_id INTEGER REFERENCES users(id),
      status TEXT NOT NULL DEFAULT 'planning' CHECK(status IN ('planning','in_progress','testing','delivered','completed','cancelled')),
      priority TEXT NOT NULL DEFAULT 'medium' CHECK(priority IN ('low','medium','high','urgent')),
      progress INTEGER DEFAULT 0 CHECK(progress >= 0 AND progress <= 100),
      start_date TEXT, end_date TEXT, description TEXT,
      created_by INTEGER REFERENCES users(id),
      created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS project_milestones (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL REFERENCES projects(id),
      name TEXT NOT NULL,
      description TEXT, due_date TEXT, completed_at TEXT,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','in_progress','completed')),
      sort_order INTEGER DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL, version TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('ai_evaluation','data_security','data_processing','bug_testing','other')),
      description TEXT, features TEXT,
      status TEXT NOT NULL DEFAULT 'development' CHECK(status IN ('development','testing','released','maintenance','deprecated')),
      release_date TEXT, documentation_url TEXT,
      created_by INTEGER REFERENCES users(id),
      created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS operation_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER REFERENCES users(id),
      action TEXT NOT NULL, module TEXT NOT NULL, detail TEXT, ip_address TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
    );

    CREATE INDEX IF NOT EXISTS idx_customers_status ON customers(status);
    CREATE INDEX IF NOT EXISTS idx_contracts_customer ON contracts(customer_id);
    CREATE INDEX IF NOT EXISTS idx_contracts_supplier ON contracts(supplier_id);
    CREATE INDEX IF NOT EXISTS idx_projects_customer ON projects(customer_id);
    CREATE INDEX IF NOT EXISTS idx_projects_manager ON projects(manager_id);
    CREATE INDEX IF NOT EXISTS idx_operation_logs_user ON operation_logs(user_id);
    CREATE INDEX IF NOT EXISTS idx_suppliers_status ON suppliers(cooperation_status);
  `);

  try { db.exec('ALTER TABLE contracts ADD COLUMN supplier_id INTEGER REFERENCES suppliers(id)'); } catch { /* column already exists */ }
}

export default db;
