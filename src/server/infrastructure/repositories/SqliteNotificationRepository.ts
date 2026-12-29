import type Database from 'better-sqlite3';
import type { NotificationDTO } from '../../../shared/types/domain';
import type { INotificationRepository } from '../../domain/interfaces/index';

interface RawNotificationRow {
  id: number;
  user_id: number;
  project_id: number | null;
  type: string;
  title: string;
  body: string;
  is_read: number;
  created_at: string;
}

export class SqliteNotificationRepository implements INotificationRepository {
  constructor(private readonly db: Database.Database) {}

  private toDTO(row: RawNotificationRow): NotificationDTO {
    return {
      id: row.id,
      userId: row.user_id,
      projectId: row.project_id,
      type: row.type,
      title: row.title,
      body: row.body,
      isRead: Boolean(row.is_read),
      createdAt: row.created_at,
    };
  }

  public create(data: {
    userId: number;
    projectId?: number | null;
    type?: string;
    title: string;
    body?: string;
  }): NotificationDTO {
    const info = this.db
      .prepare(
        `INSERT INTO notifications (user_id, project_id, type, title, body)
         VALUES (?, ?, ?, ?, ?)`
      )
      .run(
        data.userId,
        data.projectId ?? null,
        data.type ?? 'response',
        data.title,
        data.body ?? ''
      );
    const row = this.db
      .prepare(`SELECT * FROM notifications WHERE id = ?`)
      .get(Number(info.lastInsertRowid)) as RawNotificationRow;
    return this.toDTO(row);
  }

  public listByUser(userId: number, limit = 30): NotificationDTO[] {
    const safeLimit = Math.min(100, Math.max(1, limit));
    const rows = this.db
      .prepare(
        `SELECT * FROM notifications
         WHERE user_id = ?
         ORDER BY created_at DESC, id DESC
         LIMIT ?`
      )
      .all(userId, safeLimit) as RawNotificationRow[];
    return rows.map((r) => this.toDTO(r));
  }

  public countUnread(userId: number): number {
    const row = this.db
      .prepare(`SELECT COUNT(*) AS cnt FROM notifications WHERE user_id = ? AND is_read = 0`)
      .get(userId) as { cnt: number };
    return row.cnt;
  }

  public markAllRead(userId: number): void {
    this.db
      .prepare(`UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0`)
      .run(userId);
  }
}
