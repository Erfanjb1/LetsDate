import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Resolves the SQLite file location:
 *  - SQLITE_DB_PATH env var (explicit override)
 *  - /tmp on Vercel/serverless (the only writable directory; ephemeral)
 *  - data/studio.sqlite for local development & Docker (persistent volume)
 */
export function resolveDatabasePath(): string {
  if (process.env.SQLITE_DB_PATH) {
    return path.resolve(process.env.SQLITE_DB_PATH);
  }
  if (process.env.VERCEL) {
    return '/tmp/letsdate/studio.sqlite';
  }
  return path.resolve(process.cwd(), 'data', 'studio.sqlite');
}

export class SqliteDatabase {
  private readonly db: Database.Database;

  constructor(dbFilePath = resolveDatabasePath()) {
    const dir = path.dirname(dbFilePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    this.db = new Database(dbFilePath);
    // Performance & concurrency tuning for 1,000+ concurrent/active users
    this.db.pragma('journal_mode = WAL');
    this.db.pragma('synchronous = NORMAL');
    this.db.pragma('foreign_keys = ON');
    this.db.pragma('busy_timeout = 5000');
    this.db.pragma('cache_size = -16000');

    this.runMigrations();
  }

  public getConnection(): Database.Database {
    return this.db;
  }

  private runMigrations(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE COLLATE NOCASE,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'user' CHECK(role IN ('user', 'admin', 'super_admin')),
        status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'suspended')),
        gender TEXT CHECK(gender IN ('male', 'female', 'other') OR gender IS NULL),
        last_login_at TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
      CREATE INDEX IF NOT EXISTS idx_users_role_status ON users(role, status);
      CREATE INDEX IF NOT EXISTS idx_users_created_at ON users(created_at DESC);

      CREATE TABLE IF NOT EXISTS invitation_projects (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        sender_name TEXT NOT NULL,
        partner_name TEXT NOT NULL,
        theme_id TEXT NOT NULL,
        mechanic TEXT NOT NULL,
        downloads_count INTEGER NOT NULL DEFAULT 0,
        config_json TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE INDEX IF NOT EXISTS idx_projects_user_id ON invitation_projects(user_id);
      CREATE INDEX IF NOT EXISTS idx_projects_theme_id ON invitation_projects(theme_id);
      CREATE INDEX IF NOT EXISTS idx_projects_updated_at ON invitation_projects(updated_at DESC);

      CREATE TABLE IF NOT EXISTS preset_questions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        category TEXT NOT NULL,
        language TEXT NOT NULL DEFAULT 'fa' CHECK(language IN ('fa', 'en')),
        emoji TEXT NOT NULL DEFAULT '✨',
        title TEXT NOT NULL,
        subtitle TEXT NOT NULL DEFAULT '',
        type TEXT NOT NULL DEFAULT 'single' CHECK(type IN ('single', 'multiple', 'text')),
        options_json TEXT NOT NULL DEFAULT '[]',
        is_active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE INDEX IF NOT EXISTS idx_presets_lang_active ON preset_questions(language, is_active);

      CREATE TABLE IF NOT EXISTS theme_states (
        theme_id TEXT PRIMARY KEY,
        is_active INTEGER NOT NULL DEFAULT 1,
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS system_settings (
        setting_key TEXT PRIMARY KEY,
        setting_value TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS audit_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        actor_id INTEGER,
        actor_name TEXT NOT NULL,
        actor_role TEXT NOT NULL,
        action TEXT NOT NULL,
        target_type TEXT NOT NULL,
        target_id TEXT,
        details TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE INDEX IF NOT EXISTS idx_audit_created_at ON audit_logs(created_at DESC);
    `);

    // Keep existing installations working after the LetsDate rebrand:
    // migrate the old demo account emails to the new domain.
    const legacyDemoEmails: Array<[string, string]> = [
      ['superadmin@delnameh.ir', 'superadmin@letsdate.app'],
      ['admin@delnameh.ir', 'admin@letsdate.app'],
      ['erfan@delnameh.ir', 'user@letsdate.app'],
    ];
    const migrateDemoEmail = this.db.prepare(
      `UPDATE OR IGNORE users SET email = ? WHERE email = ?`
    );
    for (const [oldEmail, newEmail] of legacyDemoEmails) {
      migrateDemoEmail.run(newEmail, oldEmail);
    }
  }
}
