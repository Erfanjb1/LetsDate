import type {
  InvitationConfig,
  InvitationProjectDTO,
  UserDTO,
} from '../../shared/types/domain';
import { AppError, ForbiddenError, NotFoundError } from '../domain/errors/AppError';
import type {
  IHtmlExporter,
  IProjectRepository,
  ISystemSettingsRepository,
  IUserRepository,
} from '../domain/interfaces/index';

export class InvitationProjectService {
  constructor(
    private readonly projectRepo: IProjectRepository,
    private readonly userRepo: IUserRepository,
    private readonly settingsRepo: ISystemSettingsRepository,
    private readonly htmlExporter: IHtmlExporter
  ) {}

  private sanitizeAndValidateConfig(config: InvitationConfig): InvitationConfig {
    const settings = this.settingsRepo.getSettings();
    if (!config.senderName || !config.senderName.trim()) {
      throw new AppError('لطفاً نام خود را وارد کنید.');
    }
    if (!config.partnerName || !config.partnerName.trim()) {
      throw new AppError('لطفاً نام طرف مقابل را وارد کنید.');
    }
    if ((config.questions || []).length > settings.maxQuestionsPerProject) {
      throw new AppError(
        `حداکثر تعداد سوالات مجاز در هر دعوت‌نامه ${settings.maxQuestionsPerProject} سوال است.`
      );
    }
    return config;
  }

  public saveProject(
    actor: UserDTO,
    input: { id?: number; title?: string; config: InvitationConfig }
  ): InvitationProjectDTO {
    const validConfig = this.sanitizeAndValidateConfig(input.config);
    const autoTitle =
      input.title && input.title.trim()
        ? input.title.trim()
        : `دعوت‌نامه برای ${validConfig.partnerName.trim()}`;

    // Keep user's default gender synced if set in builder
    if (validConfig.senderGender && actor.gender !== validConfig.senderGender) {
      this.userRepo.updateProfile(actor.id, { gender: validConfig.senderGender });
    }

    if (input.id) {
      const existing = this.projectRepo.findById(input.id);
      if (!existing) throw new NotFoundError('پروژه مورد نظر یافت نشد.');
      if (existing.userId !== actor.id && actor.role === 'user') {
        throw new ForbiddenError('شما اجازه ویرایش این پروژه را ندارید.');
      }
      return this.projectRepo.update(existing.id, autoTitle, validConfig);
    }

    const settings = this.settingsRepo.getSettings();
    const currentCount = this.projectRepo.countByUser(actor.id);
    if (currentCount >= settings.maxProjectsPerUser && actor.role === 'user') {
      throw new AppError(
        `حداکثر سقف ذخیره پروژه (${settings.maxProjectsPerUser}) برای حساب شما پر شده است.`
      );
    }

    return this.projectRepo.create(actor.id, autoTitle, validConfig);
  }

  public listMyProjects(userId: number): InvitationProjectDTO[] {
    return this.projectRepo.listByUser(userId);
  }

  public getProject(actor: UserDTO, projectId: number): InvitationProjectDTO {
    const proj = this.projectRepo.findById(projectId);
    if (!proj) throw new NotFoundError('پروژه یافت نشد.');
    if (proj.userId !== actor.id && actor.role === 'user') {
      throw new ForbiddenError('عدم دسترسی به این پروژه.');
    }
    return proj;
  }

  public deleteProject(actor: UserDTO, projectId: number): void {
    const proj = this.projectRepo.findById(projectId);
    if (!proj) throw new NotFoundError('پروژه یافت نشد.');
    if (proj.userId !== actor.id && actor.role === 'user') {
      throw new ForbiddenError('عدم دسترسی برای حذف این پروژه.');
    }
    this.projectRepo.deleteById(projectId);
  }

  public exportStandaloneHtml(
    actor: UserDTO,
    input: { projectId?: number; config?: InvitationConfig }
  ): { filename: string; html: string } {
    let targetConfig: InvitationConfig;

    if (input.projectId) {
      const proj = this.getProject(actor, input.projectId);
      this.projectRepo.incrementDownloads(proj.id);
      targetConfig = input.config
        ? this.sanitizeAndValidateConfig(input.config)
        : proj.config;
    } else if (input.config) {
      targetConfig = this.sanitizeAndValidateConfig(input.config);
    } else {
      throw new AppError('اطلاعات قالب برای ساخت خروجی ارسال نشده است.');
    }

    const html = this.htmlExporter.compile(targetConfig);
    const safePartner = targetConfig.partnerName
      .trim()
      .replace(/[^a-zA-Z0-9\u0600-\u06FF_-]+/g, '_');
    const filename = `For_${safePartner || 'Special_One'}_${targetConfig.themeId}.html`;
    return { filename, html };
  }
}
