import type Database from 'better-sqlite3';
import { randomBytes } from 'node:crypto';
import type {
  ButtonMechanicType,
  InvitationConfig,
  InvitationProjectDTO,
  InvitationProjectStatsDTO,
  InvitationResponseDTO,
  PaginatedResult,
  SavedAnswer,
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
  share_slug: string | null;
  views_count: number;
  yes_count: number;
  date_at: string | null;
  date_location: string | null;
  reminder_sent: number;
  responses_count?: number;
  created_at: string;
  updated_at: string;
}

interface RawResponseRow {
  id: number;
  project_id: number;
  answers_json: string;
  created_at: string;
}

const PROJECT_SELECT = `
  SELECT p.*, u.name AS user_name, u.email AS user_email,
    (SELECT COUNT(*) FROM invitation_responses r WHERE r.project_id = p.id) AS responses_count
  FROM invitation_projects p
  LEFT JOIN users u ON u.id = p.user_id
`;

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
      shareSlug: row.share_slug ?? null,
      viewsCount: row.views_count ?? 0,
      yesCount: row.yes_count ?? 0,
      responsesCount: row.responses_count ?? 0,
      dateAt: row.date_at ?? null,
      dateLocation: row.date_location ?? null,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  private toResponseDTO(row: RawResponseRow): InvitationResponseDTO {
    let answers: Record<string, SavedAnswer> = {};
    try {
      answers = JSON.parse(row.answers_json) as Record<string, SavedAnswer>;
    } catch {
      answers = {};
    }
    return {
      id: row.id,
      projectId: row.project_id,
      answers,
      createdAt: row.created_at,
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
      .prepare(`${PROJECT_SELECT} WHERE p.id = ?`)
      .get(id) as RawProjectRow | undefined;
    return row ? this.toDTO(row) : null;
  }

  public listByUser(userId: number): InvitationProjectDTO[] {
    const rows = this.db
      .prepare(
        `${PROJECT_SELECT}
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
        `${PROJECT_SELECT}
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

  // -------------------------------------------------------------------------
  // Sharing, responses & analytics
  // -------------------------------------------------------------------------

  public ensureShareSlug(id: number): InvitationProjectDTO | null {
    const current = this.db
      .prepare(`SELECT share_slug FROM invitation_projects WHERE id = ?`)
      .get(id) as { share_slug: string | null } | undefined;
    if (!current) return null;
    if (current.share_slug) return this.findById(id);

    const checkStmt = this.db.prepare(`SELECT 1 FROM invitation_projects WHERE share_slug = ?`);
    let slug = '';
    for (let attempt = 0; attempt < 10; attempt++) {
      slug = randomBytes(6).toString('base64url');
      if (!checkStmt.get(slug)) break;
    }
    this.db.prepare(`UPDATE invitation_projects SET share_slug = ? WHERE id = ?`).run(slug, id);
    return this.findById(id);
  }

  public findByShareSlug(slug: string): InvitationProjectDTO | null {
    const row = this.db
      .prepare(`${PROJECT_SELECT} WHERE p.share_slug = ?`)
      .get(slug) as RawProjectRow | undefined;
    return row ? this.toDTO(row) : null;
  }

  public updateShareSettings(
    id: number,
    data: { dateAt: string | null; dateLocation: string | null }
  ): InvitationProjectDTO | null {
    this.db
      .prepare(
        `UPDATE invitation_projects
         SET date_at = ?, date_location = ?, reminder_sent = 0, updated_at = datetime('now')
         WHERE id = ?`
      )
      .run(data.dateAt, data.dateLocation, id);
    return this.findById(id);
  }

  public incrementViews(id: number): void {
    this.db
      .prepare(`UPDATE invitation_projects SET views_count = views_count + 1 WHERE id = ?`)
      .run(id);
  }

  public incrementYes(id: number): void {
    this.db
      .prepare(`UPDATE invitation_projects SET yes_count = yes_count + 1 WHERE id = ?`)
      .run(id);
  }

  public recordResponse(
    projectId: number,
    answers: Record<string, SavedAnswer>
  ): InvitationResponseDTO {
    const info = this.db
      .prepare(
        `INSERT INTO invitation_responses (project_id, answers_json) VALUES (?, ?)`
      )
      .run(projectId, JSON.stringify(answers));
    const row = this.db
      .prepare(`SELECT * FROM invitation_responses WHERE id = ?`)
      .get(Number(info.lastInsertRowid)) as RawResponseRow;
    return this.toResponseDTO(row);
  }

  public listResponses(projectId: number): InvitationResponseDTO[] {
    const rows = this.db
      .prepare(
        `SELECT * FROM invitation_responses WHERE project_id = ? ORDER BY created_at DESC, id DESC`
      )
      .all(projectId) as RawResponseRow[];
    return rows.map((r) => this.toResponseDTO(r));
  }

  public getStats(projectId: number): InvitationProjectStatsDTO | null {
    const project = this.findById(projectId);
    if (!project) return null;
    const responses = this.listResponses(projectId);
    const views = project.viewsCount ?? 0;
    const yesCount = project.yesCount ?? 0;
    const conversionRate = views > 0 ? Math.min(100, Math.round((yesCount / views) * 100)) : 0;
    return {
      projectId: project.id,
      title: project.title,
      partnerName: project.partnerName,
      shareSlug: project.shareSlug ?? null,
      views,
      yesCount,
      responsesCount: responses.length,
      conversionRate,
      dateAt: project.dateAt ?? null,
      dateLocation: project.dateLocation ?? null,
      responses,
    };
  }

  public listProjectsDueReminder(fromIso: string, toIso: string): InvitationProjectDTO[] {
    const rows = this.db
      .prepare(
        `${PROJECT_SELECT}
         WHERE p.date_at IS NOT NULL
           AND p.reminder_sent = 0
           AND p.yes_count > 0
           AND p.date_at >= ?
           AND p.date_at <= ?
         ORDER BY p.date_at ASC`
      )
      .all(fromIso, toIso) as RawProjectRow[];
    return rows.map((r) => this.toDTO(r));
  }

  public markReminderSent(id: number): void {
    this.db
      .prepare(`UPDATE invitation_projects SET reminder_sent = 1 WHERE id = ?`)
      .run(id);
  }
}
