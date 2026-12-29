import nodemailer from 'nodemailer';
import type { NotificationDTO } from '../../shared/types/domain';
import type {
  INotificationRepository,
  IUserRepository,
} from '../domain/interfaces/index';

export interface NotificationInput {
  userId: number;
  projectId?: number | null;
  type?: 'response' | 'reminder' | 'system';
  title: string;
  body: string;
}

/**
 * Creates in-app notifications and, when the required environment variables
 * are configured, also delivers them by email (SMTP) and Telegram (Bot API).
 * External delivery failures never break the main request.
 */
export class NotificationService {
  constructor(
    private readonly notificationRepo: INotificationRepository,
    private readonly userRepo: IUserRepository
  ) {}

  public getChannels(): { email: boolean; telegram: boolean } {
    return {
      email: Boolean(
        process.env.SMTP_HOST?.trim() &&
          process.env.SMTP_USER?.trim() &&
          process.env.SMTP_PASS?.trim()
      ),
      telegram: Boolean(process.env.TELEGRAM_BOT_TOKEN?.trim()),
    };
  }

  public listForUser(userId: number): {
    items: NotificationDTO[];
    unread: number;
    channels: { email: boolean; telegram: boolean };
  } {
    return {
      items: this.notificationRepo.listByUser(userId, 30),
      unread: this.notificationRepo.countUnread(userId),
      channels: this.getChannels(),
    };
  }

  public markAllRead(userId: number): void {
    this.notificationRepo.markAllRead(userId);
  }

  public async createAndDispatch(input: NotificationInput): Promise<NotificationDTO> {
    const notification = this.notificationRepo.create({
      userId: input.userId,
      projectId: input.projectId ?? null,
      type: input.type ?? 'response',
      title: input.title,
      body: input.body,
    });

    try {
      await this.dispatchExternal(input);
    } catch (err) {
      console.error('[Notification] external delivery failed:', err);
    }

    return notification;
  }

  private async dispatchExternal(input: NotificationInput): Promise<void> {
    const user = this.userRepo.findById(input.userId);
    if (!user) return;

    const tasks: Array<Promise<unknown>> = [];

    if (user.notifyEmail !== false && user.email) {
      tasks.push(
        this.sendEmail(user.email, input.title, `${input.title}\n\n${input.body}`)
      );
    }

    const chatId = user.telegramChatId?.trim();
    const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
    if (chatId && botToken) {
      tasks.push(
        this.sendTelegram(botToken, chatId, `*${input.title}*\n\n${input.body}`)
      );
    }

    if (tasks.length > 0) {
      await Promise.allSettled(tasks);
    }
  }

  private async sendEmail(to: string, subject: string, text: string): Promise<boolean> {
    const host = process.env.SMTP_HOST?.trim();
    const user = process.env.SMTP_USER?.trim();
    const pass = process.env.SMTP_PASS?.trim();
    if (!host || !user || !pass) return false;

    const port = Number(process.env.SMTP_PORT || 587);
    const secure = process.env.SMTP_SECURE === 'true' || port === 465;
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass },
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 10000,
    });

    await transporter.sendMail({
      from: process.env.SMTP_FROM || user,
      to,
      subject,
      text,
    });
    return true;
  }

  private async sendTelegram(botToken: string, chatId: string, text: string): Promise<boolean> {
    const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        disable_web_page_preview: true,
      }),
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      console.warn('[Notification] Telegram send failed:', res.status, detail.slice(0, 200));
      return false;
    }
    return true;
  }
}
