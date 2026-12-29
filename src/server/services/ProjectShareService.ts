import type {
  InvitationProjectDTO,
  InvitationProjectStatsDTO,
  SavedAnswer,
  UserDTO,
} from '../../shared/types/domain';
import { AppError, ForbiddenError, NotFoundError } from '../domain/errors/AppError';
import type {
  IHtmlExporter,
  IProjectRepository,
} from '../domain/interfaces/index';
import type { NotificationService } from './NotificationService';

export class ProjectShareService {
  constructor(
    private readonly projectRepo: IProjectRepository,
    private readonly htmlExporter: IHtmlExporter,
    private readonly notificationService: NotificationService
  ) {}

  private getAccessibleProject(actor: UserDTO, projectId: number): InvitationProjectDTO {
    const project = this.projectRepo.findById(projectId);
    if (!project) throw new NotFoundError('دعوت‌نامه پیدا نشد.');
    if (project.userId !== actor.id && actor.role === 'user') {
      throw new ForbiddenError('شما اجازه دسترسی به این دعوت‌نامه را ندارید.');
    }
    return project;
  }

  public ensureShare(actor: UserDTO, projectId: number): InvitationProjectDTO {
    const project = this.getAccessibleProject(actor, projectId);
    const updated = this.projectRepo.ensureShareSlug(project.id);
    if (!updated) throw new NotFoundError('دعوت‌نامه پیدا نشد.');
    return updated;
  }

  public updateShareSettings(
    actor: UserDTO,
    projectId: number,
    data: { dateAt?: string | null; dateLocation?: string | null }
  ): InvitationProjectDTO {
    const project = this.getAccessibleProject(actor, projectId);

    let dateAt: string | null = project.dateAt ?? null;
    if (data.dateAt !== undefined) {
      if (data.dateAt === null || String(data.dateAt).trim() === '') {
        dateAt = null;
      } else {
        const parsed = new Date(data.dateAt);
        if (Number.isNaN(parsed.getTime())) {
          throw new AppError('تاریخ و ساعت قرار معتبر نیست.');
        }
        dateAt = parsed.toISOString();
      }
    }

    let dateLocation: string | null = project.dateLocation ?? null;
    if (data.dateLocation !== undefined) {
      const cleaned = String(data.dateLocation || '').trim().slice(0, 200);
      dateLocation = cleaned || null;
    }

    const updated = this.projectRepo.updateShareSettings(project.id, { dateAt, dateLocation });
    if (!updated) throw new NotFoundError('دعوت‌نامه پیدا نشد.');
    return updated;
  }

  public getStats(actor: UserDTO, projectId: number): InvitationProjectStatsDTO {
    this.getAccessibleProject(actor, projectId);
    const stats = this.projectRepo.getStats(projectId);
    if (!stats) throw new NotFoundError('دعوت‌نامه پیدا نشد.');
    return stats;
  }

  /**
   * Renders the public invitation page and records a view.
   */
  public renderPublicInvitation(slug: string): string | null {
    const project = this.projectRepo.findByShareSlug(slug);
    if (!project) return null;
    this.projectRepo.incrementViews(project.id);
    return this.htmlExporter.compile(project.config, { shareSlug: project.shareSlug });
  }

  public async submitPublicResponse(slug: string, rawAnswers: unknown): Promise<{ ok: true }> {
    const project = this.projectRepo.findByShareSlug(slug);
    if (!project) throw new NotFoundError('دعوت‌نامه پیدا نشد.');

    const answers = this.sanitizeAnswers(rawAnswers);
    this.projectRepo.recordResponse(project.id, answers);
    this.projectRepo.incrementYes(project.id);

    const answerLines = Object.values(answers)
      .map((item) => {
        const value = Array.isArray(item.answer) ? item.answer.join('، ') : item.answer;
        return `${item.title || 'پرسش'}: ${value}`;
      })
      .slice(0, 12);

    const lines: string[] = [
      `${project.partnerName || 'مخاطب'} به دعوت‌نامه «${project.title}» جواب «بله» داد.`,
    ];
    if (project.dateAt) {
      lines.push(`زمان قرار: ${this.formatDateForMessage(project.dateAt, project.config.language)}`);
    }
    if (project.dateLocation) {
      lines.push(`مکان: ${project.dateLocation}`);
    }
    if (answerLines.length > 0) {
      lines.push('', 'پاسخ‌ها:', ...answerLines);
    }

    await this.notificationService.createAndDispatch({
      userId: project.userId,
      projectId: project.id,
      type: 'response',
      title: `💖 ${project.partnerName || 'مخاطب'} جواب «بله» داد!`,
      body: lines.join('\n'),
    });

    return { ok: true };
  }

  /**
   * Sends one-day-before reminders for dates that already received a "yes".
   */
  public async dispatchDueReminders(): Promise<{ sent: number }> {
    const now = new Date();
    const windowEnd = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const due = this.projectRepo.listProjectsDueReminder(
      now.toISOString(),
      windowEnd.toISOString()
    );

    let sent = 0;
    for (const project of due) {
      const lines: string[] = [
        `یادآور: قرار شما با ${project.partnerName || 'مخاطب'} نزدیک است.`,
      ];
      if (project.dateAt) {
        lines.push(`زمان: ${this.formatDateForMessage(project.dateAt, project.config.language)}`);
      }
      if (project.dateLocation) {
        lines.push(`مکان: ${project.dateLocation}`);
      }

      await this.notificationService.createAndDispatch({
        userId: project.userId,
        projectId: project.id,
        type: 'reminder',
        title: `⏰ یادآور قرار با ${project.partnerName || 'مخاطب'}`,
        body: lines.join('\n'),
      });
      this.projectRepo.markReminderSent(project.id);
      sent++;
    }
    return { sent };
  }

  private sanitizeAnswers(raw: unknown): Record<string, SavedAnswer> {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};

    const result: Record<string, SavedAnswer> = {};
    for (const [key, value] of Object.entries(raw as Record<string, unknown>).slice(0, 30)) {
      if (!value || typeof value !== 'object') continue;
      const item = value as { title?: unknown; answer?: unknown };
      const title = typeof item.title === 'string' ? item.title.slice(0, 300) : '';

      let answer: string | string[] | null = null;
      if (Array.isArray(item.answer)) {
        answer = item.answer
          .map((entry) => String(entry).slice(0, 400))
          .filter(Boolean)
          .slice(0, 20);
        if (answer.length === 0) answer = null;
      } else if (typeof item.answer === 'string') {
        const trimmed = item.answer.trim().slice(0, 2000);
        answer = trimmed || null;
      }

      if (!answer) continue;
      result[String(key).slice(0, 80)] = { title, answer };
    }

    if (JSON.stringify(result).length > 30000) {
      throw new AppError('حجم پاسخ ارسالی بیش از حد مجاز است.');
    }
    return result;
  }

  private formatDateForMessage(isoDate: string, language: 'fa' | 'en'): string {
    const date = new Date(isoDate);
    if (Number.isNaN(date.getTime())) return isoDate;
    try {
      return new Intl.DateTimeFormat(language === 'fa' ? 'fa-IR' : 'en-US', {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: process.env.APP_TIMEZONE || 'Asia/Tehran',
      }).format(date);
    } catch {
      return date.toLocaleString();
    }
  }
}
