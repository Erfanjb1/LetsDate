import type {
  AuditLogDTO,
  Gender,
  InvitationProjectDTO,
  PaginatedResult,
  PlatformStatsDTO,
  SystemSettingsDTO,
  ThemePalette,
  UserDTO,
  UserRole,
  UserStatus,
} from '../../shared/types/domain';
import {
  AppError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../domain/errors/AppError';
import type {
  IAuditLogRepository,
  IPasswordHasher,
  IProjectRepository,
  ISystemSettingsRepository,
  IThemeRepository,
  IUserRepository,
  UserQueryFilter,
} from '../domain/interfaces/index';

export class AdminManagementService {
  constructor(
    private readonly userRepo: IUserRepository,
    private readonly projectRepo: IProjectRepository,
    private readonly themeRepo: IThemeRepository,
    private readonly settingsRepo: ISystemSettingsRepository,
    private readonly auditRepo: IAuditLogRepository,
    private readonly passwordHasher: IPasswordHasher
  ) {}

  public getDashboardStats(): PlatformStatsDTO {
    return this.auditRepo.getPlatformStats();
  }

  public listUsers(filter: UserQueryFilter): PaginatedResult<UserDTO> {
    return this.userRepo.listPaginated(filter);
  }

  public listAllProjects(
    page: number,
    pageSize: number,
    search?: string
  ): PaginatedResult<InvitationProjectDTO> {
    return this.projectRepo.listAllPaginated(page, pageSize, search);
  }

  public setUserStatus(actor: UserDTO, targetUserId: number, status: UserStatus): UserDTO {
    if (actor.id === targetUserId) {
      throw new AppError('نمی‌توانید وضعیت حساب کاربری خودتان را تغییر دهید.');
    }
    const target = this.userRepo.findById(targetUserId);
    if (!target) throw new NotFoundError('کاربر مورد نظر یافت نشد.');

    // Regular Admin can ONLY manage regular 'user' accounts; Super Admin has 100% authority
    if (actor.role === 'admin' && target.role !== 'user') {
      throw new ForbiddenError(
        'ادمین عادی فقط مجاز به مدیریت کاربران عادی است. تغییر وضعیت مدیران نیازمند دسترسی سوپر ادمین است.'
      );
    }

    const updated = this.userRepo.updateStatus(targetUserId, status);
    this.auditRepo.record({
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: status === 'suspended' ? 'USER_SUSPENDED' : 'USER_ACTIVATED',
      targetType: 'user',
      targetId: String(targetUserId),
      details: `تغییر وضعیت کاربر ${target.email} به ${status}`,
    });
    return updated;
  }

  public async resetUserPassword(
    actor: UserDTO,
    targetUserId: number,
    newPassword: string
  ): Promise<void> {
    if (!newPassword || newPassword.length < 6) {
      throw new AppError('رمز عبور جدید باید حداقل ۶ کاراکتر باشد.');
    }
    const target = this.userRepo.findById(targetUserId);
    if (!target) throw new NotFoundError('کاربر یافت نشد.');

    if (actor.role === 'admin' && target.role !== 'user') {
      throw new ForbiddenError('تغییر رمز مدیران فقط در اختیار سوپر ادمین است.');
    }

    const hash = await this.passwordHasher.hash(newPassword);
    this.userRepo.updatePassword(targetUserId, hash);
    this.auditRepo.record({
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'USER_PASSWORD_RESET',
      targetType: 'user',
      targetId: String(targetUserId),
      details: `بازنشانی رمز عبور کاربر ${target.email}`,
    });
  }

  // =========================================================================
  // SUPER ADMIN EXCLUSIVE (100% CAPABILITY) OPERATIONS
  // =========================================================================

  private assertSuperAdmin(actor: UserDTO): void {
    if (actor.role !== 'super_admin') {
      throw new ForbiddenError('این قابلیت ۱۰۰٪ اختصاصی سوپر ادمین کل سیستم است.');
    }
  }

  public async createAccountBySuperAdmin(
    actor: UserDTO,
    input: {
      name: string;
      email: string;
      password: string;
      role: UserRole;
      gender?: Gender | null;
    }
  ): Promise<UserDTO> {
    this.assertSuperAdmin(actor);
    const email = input.email.trim().toLowerCase();
    if (this.userRepo.findByEmail(email)) {
      throw new ConflictError('کاربری با این ایمیل از قبل وجود دارد.');
    }
    if (!input.password || input.password.length < 6) {
      throw new AppError('رمز عبور باید حداقل ۶ کاراکتر باشد.');
    }
    const passwordHash = await this.passwordHasher.hash(input.password);
    const created = this.userRepo.create({
      name: input.name.trim(),
      email,
      passwordHash,
      role: input.role,
      status: 'active',
      gender: input.gender ?? null,
    });

    this.auditRepo.record({
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'SUPERADMIN_CREATE_ACCOUNT',
      targetType: 'user',
      targetId: String(created.id),
      details: `ایجاد حساب ${created.email} با نقش ${created.role}`,
    });
    return created;
  }

  public changeUserRole(actor: UserDTO, targetUserId: number, newRole: UserRole): UserDTO {
    this.assertSuperAdmin(actor);
    const target = this.userRepo.findById(targetUserId);
    if (!target) throw new NotFoundError('کاربر یافت نشد.');

    if (actor.id === targetUserId && newRole !== 'super_admin') {
      throw new AppError('سوپر ادمین نمی‌تواند دسترسی سوپر ادمین خودش را لغو کند.');
    }

    const updated = this.userRepo.updateRole(targetUserId, newRole);
    this.auditRepo.record({
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'SUPERADMIN_ROLE_CHANGED',
      targetType: 'user',
      targetId: String(targetUserId),
      details: `تغییر نقش ${target.email} از ${target.role} به ${newRole}`,
    });
    return updated;
  }

  public deleteUserPermanently(actor: UserDTO, targetUserId: number): void {
    this.assertSuperAdmin(actor);
    if (actor.id === targetUserId) {
      throw new AppError('نمی‌توانید حساب سوپر ادمین فعال خودتان را حذف کنید.');
    }
    const target = this.userRepo.findById(targetUserId);
    if (!target) throw new NotFoundError('کاربر یافت نشد.');

    this.userRepo.deleteById(targetUserId);
    this.auditRepo.record({
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'SUPERADMIN_USER_DELETED',
      targetType: 'user',
      targetId: String(targetUserId),
      details: `حذف کامل حساب کاربری ${target.email} (${target.name})`,
    });
  }

  public listAllThemes(actor: UserDTO): ThemePalette[] {
    this.assertSuperAdmin(actor);
    return this.themeRepo.listAll(false);
  }

  public toggleThemeActive(
    actor: UserDTO,
    themeId: string,
    isActive: boolean
  ): ThemePalette[] {
    this.assertSuperAdmin(actor);
    const list = this.themeRepo.toggleActive(themeId, isActive);
    this.auditRepo.record({
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'SUPERADMIN_THEME_TOGGLED',
      targetType: 'theme',
      targetId: themeId,
      details: `${isActive ? 'فعال‌سازی' : 'غیرفعال‌سازی'} تم ${themeId}`,
    });
    return list;
  }

  public getSystemSettings(actor: UserDTO): SystemSettingsDTO {
    this.assertSuperAdmin(actor);
    return this.settingsRepo.getSettings();
  }

  public updateSystemSettings(
    actor: UserDTO,
    partial: Partial<SystemSettingsDTO>
  ): SystemSettingsDTO {
    this.assertSuperAdmin(actor);
    const next = this.settingsRepo.updateSettings(partial);
    this.auditRepo.record({
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'SUPERADMIN_SETTINGS_UPDATED',
      targetType: 'system_settings',
      targetId: 'global',
      details: `به‌روزرسانی تنظیمات کل سیستم`,
    });
    return next;
  }

  public getAuditLogs(actor: UserDTO, page: number, pageSize: number): PaginatedResult<AuditLogDTO> {
    this.assertSuperAdmin(actor);
    return this.auditRepo.listPaginated(page, pageSize);
  }

  public exportUsersCsv(actor: UserDTO): string {
    this.assertSuperAdmin(actor);
    const users = this.userRepo.exportAllUsers();
    const header = 'ID,Name,Email,Role,Status,Gender,Projects,Downloads,CreatedAt\n';
    const lines = users.map((u) =>
      [
        u.id,
        `"${u.name.replace(/"/g, '""')}"`,
        u.email,
        u.role,
        u.status,
        u.gender || '',
        u.projectsCount || 0,
        u.downloadsCount || 0,
        u.createdAt,
      ].join(',')
    );
    return '\uFEFF' + header + lines.join('\n');
  }
}
