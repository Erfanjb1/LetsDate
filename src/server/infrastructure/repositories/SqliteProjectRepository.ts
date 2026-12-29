import type Database from 'better-sqlite3';
import type {
  ButtonMechanicType,
  InvitationConfig,
  InvitationProjectDTO,
  PaginatedResult,
} from '../../../shared/types/domain';
import type { IProjectRepository } from '../../domain/interfaces/index';
import { NotFoundError } from '../../domain/errors/AppError';

interface RawProjectRow {
  id: number;
  user_id: number;
  user_name?: string;
  user_email?: string;
  title: string;
  sender_name: string;
  partner_name: string;
  theme_id: string;
  mechanic: ButtonMechanicType;
  downloads_count: number;
  config_json: string;
  created_at: string;
  updated_at: string;
}

export class SqliteProjectRepository implements IProjectRepository {
  constructor(private readonly db: Database.Database) {}

  private toDTO(row: RawProjectRow): InvitationProjectDTO {
    return {
      id: row.id,
      userId: row.user_id,
      userName: row.user_name,
      userEmail: row.user_email,
      title: row.title,
      senderName: row.sender_name,
      partnerName: row.partner_name,
      themeId: row.theme_id,
      mechanic: row.mechanic,
      downloadsCount: row.downloads_count,
      config: JSON.parse(row.config_json) as InvitationConfig,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  public create(userId: number, title: string, config: InvitationConfig): InvitationProjectDTO {
    const info = this.db
      .prepare(
        `INSERT INTO invitation_projects
         (user_id, title, sender_name, partner_name, theme_id, mechanic, config_json)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        userId,
        title.trim(),
        config.senderName.trim(),
        config.partnerName.trim(),
        config.themeId,
        config.mechanic,
        JSON.stringify(config)
      );
    const created = this.findById(Number(info.lastInsertRowid));
    if (!created) throw new NotFoundError('خطا در ذخیره پروژه.');
    return created;
  }

  public update(id: number, title: string, config: InvitationConfig): InvitationProjectDTO {
    this.db
      .prepare(
        `UPDATE invitation_projects
         SET title = ?, sender_name = ?, partner_name = ?, theme_id = ?, mechanic = ?, config_json = ?, updated_at = datetime('now')
         WHERE id = ?`
      )
      .run(
        title.trim(),
        config.senderName.trim(),
        config.partnerName.trim(),
        config.themeId,
        config.mechanic,
        JSON.stringify(config),
        id
      );
    const updated = this.findById(id);
    if (!updated) throw new NotFoundError('پروژه یافت نشد.');
    return updated;
  }

  public findById(id: number): InvitationProjectDTO | null {
    const row = this.db
      .prepare(
        `SELECT p.*, u.name AS user_name, u.email AS user_email
         FROM invitation_projects p
         LEFT JOIN users u ON u.id = p.user_id
         WHERE p.id = ?`
      )
      .get(id) as RawProjectRow | undefined;
    return row ? this.toDTO(row) : null;
  }

  public listByUser(userId: number): InvitationProjectDTO[] {
    const rows = this.db
      .prepare(
        `SELECT p.*, u.name AS user_name, u.email AS user_email
         FROM invitation_projects p
         LEFT JOIN users u ON u.id = p.user_id
         WHERE p.user_id = ?
         ORDER BY p.updated_at DESC, p.id DESC`
      )
      .all(userId) as RawProjectRow[];
    return rows.map((r) => this.toDTO(r));
  }

  public listAllPaginated(
    page: number,
    pageSize: number,
    search?: string
  ): PaginatedResult<InvitationProjectDTO> {
    const params: Array<string | number> = [];
    let where = '';
    if (search && search.trim()) {
      const term = `%${search.trim()}%`;
      where = `WHERE (p.title LIKE ? OR p.sender_name LIKE ? OR p.partner_name LIKE ? OR u.name LIKE ? OR u.email LIKE ?)`;
      params.push(term, term, term, term, term);
    }

    const total = (
      this.db
        .prepare(
          `SELECT COUNT(*) AS cnt FROM invitation_projects p LEFT JOIN users u ON u.id = p.user_id ${where}`
        )
        .get(...params) as { cnt: number }
    ).cnt;

    const safePage = Math.max(1, page || 1);
    const safeSize = Math.min(50, Math.max(5, pageSize || 12));
    const offset = (safePage - 1) * safeSize;

    const rows = this.db
      .prepare(
        `SELECT p.*, u.name AS user_name, u.email AS user_email
         FROM invitation_projects p
         LEFT JOIN users u ON u.id = p.user_id
         ${where}
         ORDER BY p.updated_at DESC, p.id DESC
         LIMIT ? OFFSET ?`
      )
      .all(...params, safeSize, offset) as RawProjectRow[];

    return {
      items: rows.map((r) => this.toDTO(r)),
      total,
      page: safePage,
      pageSize: safeSize,
      totalPages: Math.max(1, Math.ceil(total / safeSize)),
    };
  }

  public incrementDownloads(id: number): void {
    this.db
      .prepare(
        `UPDATE invitation_projects SET downloads_count = downloads_count + 1 WHERE id = ?`
      )
      .run(id);
  }

  public countByUser(userId: number): number {
    const row = this.db
      .prepare(`SELECT COUNT(*) AS cnt FROM invitation_projects WHERE user_id = ?`)
      .get(userId) as { cnt: number };
    return row.cnt;
  }

  public deleteById(id: number): void {
    this.db.prepare(`DELETE FROM invitation_projects WHERE id = ?`).run(id);
  }
}
