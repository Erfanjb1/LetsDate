import type Database from 'better-sqlite3';
import type {
  AuditLogDTO,
  PaginatedResult,
  PlatformStatsDTO,
  SystemSettingsDTO,
  ThemePalette,
  UserDTO,
  UserRole,
  UserStatus,
  Gender,
} from '../../../shared/types/domain';
import { DEFAULT_THEMES } from '../../../shared/themes/themeRegistry';
import type {
  HtmlExportOptions,
  IAuditLogRepository,
  IHtmlExporter,
  ISystemSettingsRepository,
  IThemeRepository,
} from '../../domain/interfaces/index';
import { generateStandaloneInvitationHtml } from '../../../shared/generator/standaloneHtmlBuilder';

export class SqliteThemeRepository implements IThemeRepository {
  constructor(private readonly db: Database.Database) {}

  public seedDefaultsIfMissing(themes: ThemePalette[]): void {
    const stmt = this.db.prepare(
      `INSERT OR IGNORE INTO theme_states (theme_id, is_active) VALUES (?, ?)`
    );
    const tx = this.db.transaction((items: ThemePalette[]) => {
      for (const t of items) {
        stmt.run(t.id, t.isActive ? 1 : 0);
      }
    });
    tx(themes);
  }

  public listAll(activeOnly = false): ThemePalette[] {
    const rows = this.db.prepare(`SELECT theme_id, is_active FROM theme_states`).all() as Array<{
      theme_id: string;
      is_active: number;
    }>;
    const stateMap = new Map(rows.map((r) => [r.theme_id, Boolean(r.is_active)]));
    const merged = DEFAULT_THEMES.map((t) => ({
      ...t,
      isActive: stateMap.has(t.id) ? stateMap.get(t.id)! : t.isActive,
    }));
    return activeOnly ? merged.filter((t) => t.isActive) : merged;
  }

  public toggleActive(themeId: string, isActive: boolean): ThemePalette[] {
    this.db
      .prepare(
        `INSERT INTO theme_states (theme_id, is_active, updated_at)
         VALUES (?, ?, datetime('now'))
         ON CONFLICT(theme_id) DO UPDATE SET is_active = excluded.is_active, updated_at = datetime('now')`
      )
      .run(themeId, isActive ? 1 : 0);
    return this.listAll(false);
  }
}

export class SqliteSystemSettingsRepository implements ISystemSettingsRepository {
  private readonly defaults: SystemSettingsDTO = {
    allowRegistration: true,
    maxProjectsPerUser: 50,
    maxQuestionsPerProject: 10,
    platformAnnouncement: '',
    defaultThemeId: 'nasim-classic',
  };

  constructor(private readonly db: Database.Database) {}

  public getSettings(): SystemSettingsDTO {
    const rows = this.db
      .prepare(`SELECT setting_key, setting_value FROM system_settings`)
      .all() as Array<{ setting_key: string; setting_value: string }>;
    const map = new Map(rows.map((r) => [r.setting_key, r.setting_value]));

    return {
      allowRegistration: map.has('allowRegistration')
        ? map.get('allowRegistration') === 'true'
        : this.defaults.allowRegistration,
      maxProjectsPerUser: map.has('maxProjectsPerUser')
        ? Number(map.get('maxProjectsPerUser'))
        : this.defaults.maxProjectsPerUser,
      maxQuestionsPerProject: map.has('maxQuestionsPerProject')
        ? Number(map.get('maxQuestionsPerProject'))
        : this.defaults.maxQuestionsPerProject,
      platformAnnouncement: map.get('platformAnnouncement') ?? this.defaults.platformAnnouncement,
      defaultThemeId: map.get('defaultThemeId') ?? this.defaults.defaultThemeId,
    };
  }

  public updateSettings(partial: Partial<SystemSettingsDTO>): SystemSettingsDTO {
    const current = { ...this.getSettings(), ...partial };
    const upsert = this.db.prepare(
      `INSERT INTO system_settings (setting_key, setting_value)
       VALUES (?, ?)
       ON CONFLICT(setting_key) DO UPDATE SET setting_value = excluded.setting_value`
    );
    const tx = this.db.transaction(() => {
      upsert.run('allowRegistration', String(current.allowRegistration));
      upsert.run('maxProjectsPerUser', String(current.maxProjectsPerUser));
      upsert.run('maxQuestionsPerProject', String(current.maxQuestionsPerProject));
      upsert.run('platformAnnouncement', String(current.platformAnnouncement));
      upsert.run('defaultThemeId', String(current.defaultThemeId));
    });
    tx();
    return this.getSettings();
  }
}

export class SqliteAuditLogRepository implements IAuditLogRepository {
  constructor(private readonly db: Database.Database) {}

  public record(entry: {
    actorId: number | null;
    actorName: string;
    actorRole: string;
    action: string;
    targetType: string;
    targetId?: string | null;
    details: string;
  }): void {
    this.db
      .prepare(
        `INSERT INTO audit_logs (actor_id, actor_name, actor_role, action, target_type, target_id, details)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        entry.actorId,
        entry.actorName,
        entry.actorRole,
        entry.action,
        entry.targetType,
        entry.targetId ?? null,
        entry.details
      );
  }

  public listPaginated(page: number, pageSize: number): PaginatedResult<AuditLogDTO> {
    const total = (
      this.db.prepare(`SELECT COUNT(*) AS cnt FROM audit_logs`).get() as { cnt: number }
    ).cnt;
    const safePage = Math.max(1, page || 1);
    const safeSize = Math.min(100, Math.max(10, pageSize || 20));
    const offset = (safePage - 1) * safeSize;

    const rows = this.db
      .prepare(`SELECT * FROM audit_logs ORDER BY id DESC LIMIT ? OFFSET ?`)
      .all(safeSize, offset) as Array<{
      id: number;
      actor_id: number | null;
      actor_name: string;
      actor_role: string;
      action: string;
      target_type: string;
      target_id: string | null;
      details: string;
      created_at: string;
    }>;

    return {
      items: rows.map((r) => ({
        id: r.id,
        actorId: r.actor_id,
        actorName: r.actor_name,
        actorRole: r.actor_role,
        action: r.action,
        targetType: r.target_type,
        targetId: r.target_id,
        details: r.details,
        createdAt: r.created_at,
      })),
      total,
      page: safePage,
      pageSize: safeSize,
      totalPages: Math.max(1, Math.ceil(total / safeSize)),
    };
  }

  public getPlatformStats(): PlatformStatsDTO {
    const counts = this.db
      .prepare(
        `SELECT
          COUNT(*) AS totalUsers,
          SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) AS activeUsers,
          SUM(CASE WHEN status = 'suspended' THEN 1 ELSE 0 END) AS suspendedUsers,
          SUM(CASE WHEN role = 'admin' THEN 1 ELSE 0 END) AS totalAdmins,
          SUM(CASE WHEN role = 'super_admin' THEN 1 ELSE 0 END) AS totalSuperAdmins
         FROM users`
      )
      .get() as {
      totalUsers: number;
      activeUsers: number | null;
      suspendedUsers: number | null;
      totalAdmins: number | null;
      totalSuperAdmins: number | null;
    };

    const projStats = this.db
      .prepare(
        `SELECT COUNT(*) AS totalProjects, COALESCE(SUM(downloads_count), 0) AS totalDownloads
         FROM invitation_projects`
      )
      .get() as { totalProjects: number; totalDownloads: number };

    const popularThemes = this.db
      .prepare(
        `SELECT theme_id AS themeId, COUNT(*) AS count
         FROM invitation_projects
         GROUP BY theme_id
         ORDER BY count DESC
         LIMIT 6`
      )
      .all() as Array<{ themeId: string; count: number }>;

    const recentRows = this.db
      .prepare(
        `SELECT u.id, u.name, u.email, u.role, u.status, u.gender, u.last_login_at, u.created_at,
          (SELECT COUNT(*) FROM invitation_projects p WHERE p.user_id = u.id) AS projects_count,
          (SELECT COALESCE(SUM(p.downloads_count), 0) FROM invitation_projects p WHERE p.user_id = u.id) AS downloads_count
         FROM users u ORDER BY u.id DESC LIMIT 6`
      )
      .all() as Array<{
      id: number;
      name: string;
      email: string;
      role: UserRole;
      status: UserStatus;
      gender: Gender | null;
      projects_count: number;
      downloads_count: number;
      last_login_at: string | null;
      created_at: string;
    }>;

    const recentUsers: UserDTO[] = recentRows.map((r) => ({
      id: r.id,
      name: r.name,
      email: r.email,
      role: r.role,
      status: r.status,
      gender: r.gender,
      projectsCount: r.projects_count,
      downloadsCount: r.downloads_count,
      lastLoginAt: r.last_login_at,
      createdAt: r.created_at,
    }));

    return {
      totalUsers: counts.totalUsers || 0,
      activeUsers: counts.activeUsers || 0,
      suspendedUsers: counts.suspendedUsers || 0,
      totalAdmins: counts.totalAdmins || 0,
      totalSuperAdmins: counts.totalSuperAdmins || 0,
      totalProjects: projStats.totalProjects || 0,
      totalDownloads: projStats.totalDownloads || 0,
      popularThemes,
      recentUsers,
    };
  }
}

export class StandaloneHtmlExporter implements IHtmlExporter {
  constructor(private readonly themeRepo: IThemeRepository) {}

  public compile(
    config: Parameters<typeof generateStandaloneInvitationHtml>[0],
    options?: HtmlExportOptions
  ): string {
    const themes = this.themeRepo.listAll(false);
    return generateStandaloneInvitationHtml(config, themes, options);
  }
}
