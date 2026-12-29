import type {
  AuditLogDTO,
  Gender,
  InvitationConfig,
  InvitationProjectDTO,
  InvitationProjectStatsDTO,
  InvitationResponseDTO,
  NotificationDTO,
  PaginatedResult,
  PlatformStatsDTO,
  PresetQuestionDTO,
  QuestionOption,
  QuestionType,
  SavedAnswer,
  SystemSettingsDTO,
  TemplateLanguage,
  ThemePalette,
  UserDTO,
  UserRole,
  UserStatus,
} from '../../../shared/types/domain';

export interface TokenPayload {
  userId: number;
  email: string;
  role: UserRole;
  iat: number;
  exp: number;
}

export interface IPasswordHasher {
  hash(plain: string): Promise<string>;
  verify(plain: string, storedHash: string): Promise<boolean>;
}

export interface ITokenService {
  sign(payload: { userId: number; email: string; role: UserRole }): string;
  verify(token: string): TokenPayload | null;
}

export interface UserRecord extends UserDTO {
  passwordHash: string;
}

export interface UserQueryFilter {
  search?: string;
  role?: UserRole | 'all';
  status?: UserStatus | 'all';
  gender?: Gender | 'all';
  page: number;
  pageSize: number;
}

// Segregated User Reader & Writer Interfaces (ISP)
export interface IUserReader {
  findById(id: number): UserRecord | null;
  findByEmail(email: string): UserRecord | null;
  listPaginated(filter: UserQueryFilter): PaginatedResult<UserDTO>;
  exportAllUsers(): UserDTO[];
}

export interface IUserWriter {
  create(data: {
    name: string;
    email: string;
    passwordHash: string;
    role?: UserRole;
    status?: UserStatus;
    gender?: Gender | null;
  }): UserDTO;
  updateProfile(
    id: number,
    data: {
      name?: string;
      gender?: Gender | null;
      telegramChatId?: string | null;
      notifyEmail?: boolean;
    }
  ): UserDTO;
  updatePassword(id: number, passwordHash: string): void;
  updateRole(id: number, role: UserRole): UserDTO;
  updateStatus(id: number, status: UserStatus): UserDTO;
  touchLastLogin(id: number): void;
  deleteById(id: number): void;
}

export interface IUserRepository extends IUserReader, IUserWriter {}

export interface IProjectRepository {
  create(userId: number, title: string, config: InvitationConfig): InvitationProjectDTO;
  update(id: number, title: string, config: InvitationConfig): InvitationProjectDTO;
  findById(id: number): InvitationProjectDTO | null;
  listByUser(userId: number): InvitationProjectDTO[];
  listAllPaginated(page: number, pageSize: number, search?: string): PaginatedResult<InvitationProjectDTO>;
  incrementDownloads(id: number): void;
  countByUser(userId: number): number;
  deleteById(id: number): void;

  // Sharing, responses & analytics
  ensureShareSlug(id: number): InvitationProjectDTO | null;
  findByShareSlug(slug: string): InvitationProjectDTO | null;
  updateShareSettings(
    id: number,
    data: { dateAt: string | null; dateLocation: string | null }
  ): InvitationProjectDTO | null;
  incrementViews(id: number): void;
  incrementYes(id: number): void;
  recordResponse(projectId: number, answers: Record<string, SavedAnswer>): InvitationResponseDTO;
  listResponses(projectId: number): InvitationResponseDTO[];
  getStats(projectId: number): InvitationProjectStatsDTO | null;
  listProjectsDueReminder(fromIso: string, toIso: string): InvitationProjectDTO[];
  markReminderSent(id: number): void;
}

export interface INotificationRepository {
  create(data: {
    userId: number;
    projectId?: number | null;
    type?: string;
    title: string;
    body?: string;
  }): NotificationDTO;
  listByUser(userId: number, limit?: number): NotificationDTO[];
  countUnread(userId: number): number;
  markAllRead(userId: number): void;
}

export interface IPresetQuestionRepository {
  listAll(activeOnly?: boolean, language?: TemplateLanguage): PresetQuestionDTO[];
  findById(id: number): PresetQuestionDTO | null;
  create(data: {
    category: string;
    language: TemplateLanguage;
    emoji: string;
    title: string;
    subtitle: string;
    type: QuestionType;
    options: QuestionOption[];
    isActive?: boolean;
  }): PresetQuestionDTO;
  update(
    id: number,
    data: Partial<{
      category: string;
      language: TemplateLanguage;
      emoji: string;
      title: string;
      subtitle: string;
      type: QuestionType;
      options: QuestionOption[];
      isActive: boolean;
    }>
  ): PresetQuestionDTO;
  deleteById(id: number): void;
  count(): number;
}

export interface IThemeRepository {
  listAll(activeOnly?: boolean): ThemePalette[];
  toggleActive(themeId: string, isActive: boolean): ThemePalette[];
  seedDefaultsIfMissing(themes: ThemePalette[]): void;
}

export interface ISystemSettingsRepository {
  getSettings(): SystemSettingsDTO;
  updateSettings(partial: Partial<SystemSettingsDTO>): SystemSettingsDTO;
}

export interface IAuditLogRepository {
  record(entry: {
    actorId: number | null;
    actorName: string;
    actorRole: string;
    action: string;
    targetType: string;
    targetId?: string | null;
    details: string;
  }): void;
  listPaginated(page: number, pageSize: number): PaginatedResult<AuditLogDTO>;
  getPlatformStats(): PlatformStatsDTO;
}

export interface HtmlExportOptions {
  shareSlug?: string | null;
}

export interface IHtmlExporter {
  compile(config: InvitationConfig, options?: HtmlExportOptions): string;
}
