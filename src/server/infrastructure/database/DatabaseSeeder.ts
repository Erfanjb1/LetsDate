import { DEFAULT_THEMES } from '../../../shared/themes/themeRegistry';
import {
  createDefaultInvitationConfig,
  INITIAL_PRESET_QUESTIONS,
} from '../../../shared/presets/defaultPresets';
import type {
  IAuditLogRepository,
  IPasswordHasher,
  IPresetQuestionRepository,
  IProjectRepository,
  IThemeRepository,
  IUserRepository,
} from '../../domain/interfaces/index';

export class DatabaseSeeder {
  constructor(
    private readonly userRepo: IUserRepository,
    private readonly projectRepo: IProjectRepository,
    private readonly presetRepo: IPresetQuestionRepository,
    private readonly themeRepo: IThemeRepository,
    private readonly auditRepo: IAuditLogRepository,
    private readonly passwordHasher: IPasswordHasher
  ) {}

  public async seedIfNeeded(): Promise<void> {
    this.themeRepo.seedDefaultsIfMissing(DEFAULT_THEMES);

    if (this.presetRepo.count() === 0) {
      for (const preset of INITIAL_PRESET_QUESTIONS) {
        this.presetRepo.create({
          category: preset.category,
          language: preset.language,
          emoji: preset.emoji,
          title: preset.title,
          subtitle: preset.subtitle,
          type: preset.type,
          options: preset.options,
          isActive: true,
        });
      }
    }

    if (!this.userRepo.findByEmail('superadmin@letsdate.app')) {
      const superHash = await this.passwordHasher.hash('SuperAdmin@123');
      const superUser = this.userRepo.create({
        name: 'مدیر ارشد',
        email: 'superadmin@letsdate.app',
        passwordHash: superHash,
        role: 'super_admin',
        status: 'active',
        gender: 'male',
      });

      const adminHash = await this.passwordHasher.hash('Admin@123');
      this.userRepo.create({
        name: 'ادمین سایت',
        email: 'admin@letsdate.app',
        passwordHash: adminHash,
        role: 'admin',
        status: 'active',
        gender: 'female',
      });

      const userHash = await this.passwordHasher.hash('User@123');
      const demoUser = this.userRepo.create({
        name: 'کاربر نمونه',
        email: 'user@letsdate.app',
        passwordHash: userHash,
        role: 'user',
        status: 'active',
        gender: 'male',
      });

      // Sample invitation projects for the demo account
      const faCfg = createDefaultInvitationConfig('fa', 'male', 'کاربر نمونه', 'سارا');
      faCfg.themeId = 'nasim-classic';
      faCfg.mechanic = 'runaway-dodge';
      const p1 = this.projectRepo.create(demoUser.id, 'دعوت‌نامه نمونه برای سارا ✨', faCfg);
      this.projectRepo.incrementDownloads(p1.id);
      this.projectRepo.incrementDownloads(p1.id);

      const burgundyCfg = createDefaultInvitationConfig('fa', 'male', 'کاربر نمونه', 'سارا');
      burgundyCfg.themeId = 'velvet-burgundy';
      burgundyCfg.mechanic = 'broken-hinge-parachute';
      const p2 = this.projectRepo.create(demoUser.id, 'دعوت‌نامه نمونه با تم زرشکی 🍷', burgundyCfg);
      this.projectRepo.incrementDownloads(p2.id);

      // Seed additional realistic users to showcase User Management filtering & pagination
      const demoUsers: Array<{
        name: string;
        email: string;
        gender: 'male' | 'female' | 'other';
        status: 'active' | 'suspended';
        partner: string;
        theme: string;
      }> = [
        {
          name: 'آرمان کاظمی',
          email: 'arman@example.com',
          gender: 'male',
          status: 'active',
          partner: 'پریسا',
          theme: 'midnight-starlight',
        },
        {
          name: 'نگین کریمی',
          email: 'negin@example.com',
          gender: 'female',
          status: 'active',
          partner: 'امیرحسین',
          theme: 'lavender-dream',
        },
        {
          name: 'کیانوش فرهادی',
          email: 'kianoush@example.com',
          gender: 'male',
          status: 'active',
          partner: 'ملیکا',
          theme: 'emerald-garden',
        },
        {
          name: 'مهسا شریفی',
          email: 'mahsa@example.com',
          gender: 'female',
          status: 'active',
          partner: 'سهراب',
          theme: 'sakura-blossom',
        },
        {
          name: 'پارسا نادری',
          email: 'parsa@example.com',
          gender: 'male',
          status: 'suspended',
          partner: 'یاسمن',
          theme: 'sunset-terracotta',
        },
        {
          name: 'دریا تهرانی',
          email: 'darya@example.com',
          gender: 'female',
          status: 'active',
          partner: 'نیما',
          theme: 'ocean-pearl',
        },
      ];

      for (const du of demoUsers) {
        const u = this.userRepo.create({
          name: du.name,
          email: du.email,
          passwordHash: userHash,
          role: 'user',
          status: du.status,
          gender: du.gender,
        });
        const cfg = createDefaultInvitationConfig('fa', du.gender, du.name.split(' ')[0], du.partner);
        cfg.themeId = du.theme;
        this.projectRepo.create(u.id, `سورپرایز قرار برای ${du.partner}`, cfg);
      }

      this.auditRepo.record({
        actorId: superUser.id,
        actorName: superUser.name,
        actorRole: 'super_admin',
        action: 'SYSTEM_INITIALIZED',
        targetType: 'system',
        targetId: '1',
        details: 'راه‌اندازی اولیه LetsDate با تم‌ها و سوالات آماده',
      });
    }
  }
}
