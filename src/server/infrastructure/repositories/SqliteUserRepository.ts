import type Database from 'better-sqlite3';
import type {
  Gender,
  PaginatedResult,
  UserDTO,
  UserRole,
  UserStatus,
} from '../../../shared/types/domain';
import type {
  IUserRepository,
  UserQueryFilter,
  UserRecord,
} from '../../domain/interfaces/index';
import { NotFoundError } from '../../domain/errors/AppError';

interface RawUserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  status: UserStatus;
  gender: Gender | null;
  projects_count?: number;
  downloads_count?: number;
  last_login_at: string | null;
  created_at: string;
  telegram_chat_id?: string | null;
  notify_email?: number;
}

export class SqliteUserRepository implements IUserRepository {
  constructor(private readonly db: Database.Database) {}

  private toDTO(row: RawUserRow): UserDTO {
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
      status: row.status,
      gender: row.gender,
      projectsCount: row.projects_count ?? 0,
      downloadsCount: row.downloads_count ?? 0,
      lastLoginAt: row.last_login_at,
      createdAt: row.created_at,
      telegramChatId: row.telegram_chat_id ?? null,
      notifyEmail: row.notify_email === undefined ? true : Boolean(row.notify_email),
    };
  }

  private toRecord(row: RawUserRow): UserRecord {
    return {
      ...this.toDTO(row),
      passwordHash: row.password_hash,
    };
  }

  public findById(id: number): UserRecord | null {
    const row = this.db
      .prepare(
        `SELECT u.*,
          (SELECT COUNT(*) FROM invitation_projects p WHERE p.user_id = u.id) AS projects_count,
          (SELECT COALESCE(SUM(p.downloads_count), 0) FROM invitation_projects p WHERE p.user_id = u.id) AS downloads_count
         FROM users u WHERE u.id = ?`
      )
      .get(id) as RawUserRow | undefined;
    return row ? this.toRecord(row) : null;
  }

  public findByEmail(email: string): UserRecord | null {
    const row = this.db
      .prepare(
        `SELECT u.*,
          (SELECT COUNT(*) FROM invitation_projects p WHERE p.user_id = u.id) AS projects_count,
          (SELECT COALESCE(SUM(p.downloads_count), 0) FROM invitation_projects p WHERE p.user_id = u.id) AS downloads_count
         FROM users u WHERE LOWER(u.email) = LOWER(?)`
      )
      .get(email.trim()) as RawUserRow | undefined;
    return row ? this.toRecord(row) : null;
  }

  public listPaginated(filter: UserQueryFilter): PaginatedResult<UserDTO> {
    const conditions: string[] = [];
    const params: Array<string | number> = [];

    if (filter.search && filter.search.trim()) {
      const term = `%${filter.search.trim()}%`;
      conditions.push('(u.name LIKE ? OR u.email LIKE ?)');
      params.push(term, term);
    }
    if (filter.role && filter.role !== 'all') {
      conditions.push('u.role = ?');
      params.push(filter.role);
    }
    if (filter.status && filter.status !== 'all') {
      conditions.push('u.status = ?');
      params.push(filter.status);
    }
    if (filter.gender && filter.gender !== 'all') {
      conditions.push('u.gender = ?');
      params.push(filter.gender);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const countRow = this.db
      .prepare(`SELECT COUNT(*) AS cnt FROM users u ${whereClause}`)
      .get(...params) as { cnt: number };
    const total = countRow.cnt;

    const page = Math.max(1, filter.page || 1);
    const pageSize = Math.min(100, Math.max(5, filter.pageSize || 15));
    const offset = (page - 1) * pageSize;

    const rows = this.db
      .prepare(
        `SELECT u.*,
          (SELECT COUNT(*) FROM invitation_projects p WHERE p.user_id = u.id) AS projects_count,
          (SELECT COALESCE(SUM(p.downloads_count), 0) FROM invitation_projects p WHERE p.user_id = u.id) AS downloads_count
         FROM users u
         ${whereClause}
         ORDER BY
           CASE u.role WHEN 'super_admin' THEN 1 WHEN 'admin' THEN 2 ELSE 3 END,
           u.id DESC
         LIMIT ? OFFSET ?`
      )
      .all(...params, pageSize, offset) as RawUserRow[];

    return {
      items: rows.map((r) => this.toDTO(r)),
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    };
  }

  public exportAllUsers(): UserDTO[] {
    const rows = this.db
      .prepare(
        `SELECT u.*,
          (SELECT COUNT(*) FROM invitation_projects p WHERE p.user_id = u.id) AS projects_count,
          (SELECT COALESCE(SUM(p.downloads_count), 0) FROM invitation_projects p WHERE p.user_id = u.id) AS downloads_count
         FROM users u ORDER BY u.id ASC`
      )
      .all() as RawUserRow[];
    return rows.map((r) => this.toDTO(r));
  }

  public create(data: {
    name: string;
    email: string;
    passwordHash: string;
    role?: UserRole;
    status?: UserStatus;
    gender?: Gender | null;
  }): UserDTO {
    const info = this.db
      .prepare(
        `INSERT INTO users (name, email, password_hash, role, status, gender, last_login_at)
         VALUES (?, ?, ?, ?, ?, ?, datetime('now'))`
      )
      .run(
        data.name.trim(),
        data.email.trim().toLowerCase(),
        data.passwordHash,
        data.role || 'user',
        data.status || 'active',
        data.gender ?? null
      );
    const created = this.findById(Number(info.lastInsertRowid));
    if (!created) throw new NotFoundError('خطا در ایجاد کاربر.');
    const { passwordHash: _ignored, ...dto } = created;
    return dto;
  }

  public updateProfile(
    id: number,
    data: {
      name?: string;
      gender?: Gender | null;
      telegramChatId?: string | null;
      notifyEmail?: boolean;
    }
  ): UserDTO {
    const current = this.findById(id);
    if (!current) throw new NotFoundError('کاربر یافت نشد.');

    const nextName = data.name !== undefined ? data.name.trim() : current.name;
    const nextGender = data.gender !== undefined ? data.gender : current.gender;
    const nextTelegram =
      data.telegramChatId !== undefined
        ? data.telegramChatId
        : current.telegramChatId ?? null;
    const nextNotifyEmail =
      data.notifyEmail !== undefined
        ? data.notifyEmail
          ? 1
          : 0
        : current.notifyEmail === false
        ? 0
        : 1;

    this.db
      .prepare(
        `UPDATE users
         SET name = ?, gender = ?, telegram_chat_id = ?, notify_email = ?
         WHERE id = ?`
      )
      .run(nextName, nextGender, nextTelegram, nextNotifyEmail, id);

    const updated = this.findById(id)!;
    const { passwordHash: _ignored, ...dto } = updated;
    return dto;
  }

  public updatePassword(id: number, passwordHash: string): void {
    this.db.prepare(`UPDATE users SET password_hash = ? WHERE id = ?`).run(passwordHash, id);
  }

  public updateRole(id: number, role: UserRole): UserDTO {
    this.db.prepare(`UPDATE users SET role = ? WHERE id = ?`).run(role, id);
    const updated = this.findById(id);
    if (!updated) throw new NotFoundError('کاربر یافت نشد.');
    const { passwordHash: _ignored, ...dto } = updated;
    return dto;
  }

  public updateStatus(id: number, status: UserStatus): UserDTO {
    this.db.prepare(`UPDATE users SET status = ? WHERE id = ?`).run(status, id);
    const updated = this.findById(id);
    if (!updated) throw new NotFoundError('کاربر یافت نشد.');
    const { passwordHash: _ignored, ...dto } = updated;
    return dto;
  }

  public touchLastLogin(id: number): void {
    this.db.prepare(`UPDATE users SET last_login_at = datetime('now') WHERE id = ?`).run(id);
  }

  public deleteById(id: number): void {
    this.db.prepare(`DELETE FROM users WHERE id = ?`).run(id);
  }
}
