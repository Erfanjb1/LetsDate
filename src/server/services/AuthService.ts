import type { Gender, UserDTO } from '../../shared/types/domain';
import {
  AppError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from '../domain/errors/AppError';
import type {
  IAuditLogRepository,
  IPasswordHasher,
  ISystemSettingsRepository,
  ITokenService,
  IUserRepository,
} from '../domain/interfaces/index';

export class AuthService {
  constructor(
    private readonly userRepo: IUserRepository,
    private readonly passwordHasher: IPasswordHasher,
    private readonly tokenService: ITokenService,
    private readonly settingsRepo: ISystemSettingsRepository,
    private readonly auditRepo: IAuditLogRepository
  ) {}

  public async register(input: {
    name: string;
    email: string;
    password: string;
    gender?: Gender | null;
  }): Promise<{ user: UserDTO; token: string }> {
    const settings = this.settingsRepo.getSettings();
    if (!settings.allowRegistration) {
      throw new ForbiddenError('ثبت‌نام کاربران جدید در حال حاضر توسط مدیریت غیرفعال شده است.');
    }

    const email = input.email.trim().toLowerCase();
    if (!input.name.trim() || input.name.trim().length < 2) {
      throw new AppError('لطفاً نام معتبر (حداقل ۲ حرف) وارد کنید.');
    }
    if (!email.includes('@') || email.length < 5) {
      throw new AppError('لطفاً یک آدرس ایمیل معتبر وارد کنید.');
    }
    if (!input.password || input.password.length < 6) {
      throw new AppError('رمز عبور باید حداقل ۶ کاراکتر باشد.');
    }

    const existing = this.userRepo.findByEmail(email);
    if (existing) {
      throw new ConflictError('این ایمیل قبلاً در سایت ثبت‌نام شده است.');
    }

    const passwordHash = await this.passwordHasher.hash(input.password);
    const user = this.userRepo.create({
      name: input.name.trim(),
      email,
      passwordHash,
      role: 'user',
      status: 'active',
      gender: input.gender ?? null,
    });

    const token = this.tokenService.sign({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    this.auditRepo.record({
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      action: 'USER_REGISTERED',
      targetType: 'user',
      targetId: String(user.id),
      details: `ثبت‌نام کاربر جدید با ایمیل ${user.email}`,
    });

    return { user, token };
  }

  public async login(input: {
    email: string;
    password: string;
  }): Promise<{ user: UserDTO; token: string }> {
    const record = this.userRepo.findByEmail(input.email.trim());
    if (!record) {
      throw new UnauthorizedError('ایمیل یا رمز عبور اشتباه است.');
    }

    const valid = await this.passwordHasher.verify(input.password, record.passwordHash);
    if (!valid) {
      throw new UnauthorizedError('ایمیل یا رمز عبور اشتباه است.');
    }

    if (record.status === 'suspended') {
      throw new ForbiddenError(
        'حساب کاربری شما مسدود شده است. لطفاً با مدیریت سایت تماس بگیرید.'
      );
    }

    this.userRepo.touchLastLogin(record.id);
    const refreshed = this.userRepo.findById(record.id)!;
    const { passwordHash: _ignored, ...user } = refreshed;

    const token = this.tokenService.sign({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    return { user, token };
  }

  public getCurrentUser(userId: number): UserDTO {
    const record = this.userRepo.findById(userId);
    if (!record) throw new UnauthorizedError('نشست کاربری معتبر نیست.');
    if (record.status === 'suspended') {
      throw new ForbiddenError('حساب کاربری شما مسدود شده است.');
    }
    const { passwordHash: _ignored, ...user } = record;
    return user;
  }

  public updateOwnProfile(
    userId: number,
    data: {
      name?: string;
      gender?: Gender | null;
      telegramChatId?: string | null;
      notifyEmail?: boolean;
    }
  ): UserDTO {
    if (data.name !== undefined && data.name.trim().length < 2) {
      throw new AppError('نام باید حداقل ۲ کاراکتر باشد.');
    }

    let telegramChatId: string | null | undefined;
    if (data.telegramChatId !== undefined) {
      const cleaned = String(data.telegramChatId ?? '').trim();
      if (cleaned && !/^-?\d{3,25}$/.test(cleaned)) {
        throw new AppError('شناسه تلگرام (Chat ID) باید فقط شامل عدد باشد.');
      }
      telegramChatId = cleaned || null;
    }

    return this.userRepo.updateProfile(userId, {
      name: data.name,
      gender: data.gender,
      telegramChatId,
      notifyEmail: data.notifyEmail,
    });
  }

  public async changeOwnPassword(
    userId: number,
    currentPassword: string,
    newPassword: string
  ): Promise<void> {
    const record = this.userRepo.findById(userId);
    if (!record) throw new NotFoundError('کاربر یافت نشد.');

    const ok = await this.passwordHasher.verify(currentPassword, record.passwordHash);
    if (!ok) {
      throw new AppError('رمز عبور فعلی اشتباه است.');
    }
    if (!newPassword || newPassword.length < 6) {
      throw new AppError('رمز عبور جدید باید حداقل ۶ کاراکتر باشد.');
    }
    const nextHash = await this.passwordHasher.hash(newPassword);
    this.userRepo.updatePassword(userId, nextHash);
  }
}
