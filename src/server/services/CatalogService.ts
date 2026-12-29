import type {
  PresetQuestionDTO,
  QuestionOption,
  QuestionType,
  SystemSettingsDTO,
  TemplateLanguage,
  ThemePalette,
  UserDTO,
} from '../../shared/types/domain';
import { AppError } from '../domain/errors/AppError';
import type {
  IAuditLogRepository,
  IPresetQuestionRepository,
  ISystemSettingsRepository,
  IThemeRepository,
} from '../domain/interfaces/index';

export class CatalogService {
  constructor(
    private readonly themeRepo: IThemeRepository,
    private readonly presetRepo: IPresetQuestionRepository,
    private readonly settingsRepo: ISystemSettingsRepository,
    private readonly auditRepo: IAuditLogRepository
  ) {}

  public getPublicBootstrap(): {
    themes: ThemePalette[];
    presets: PresetQuestionDTO[];
    settings: Pick<
      SystemSettingsDTO,
      'allowRegistration' | 'maxQuestionsPerProject' | 'platformAnnouncement' | 'defaultThemeId'
    >;
  } {
    const s = this.settingsRepo.getSettings();
    return {
      themes: this.themeRepo.listAll(true),
      presets: this.presetRepo.listAll(true),
      settings: {
        allowRegistration: s.allowRegistration,
        maxQuestionsPerProject: s.maxQuestionsPerProject,
        platformAnnouncement: s.platformAnnouncement,
        defaultThemeId: s.defaultThemeId,
      },
    };
  }

  public listAllPresetsForAdmin(): PresetQuestionDTO[] {
    return this.presetRepo.listAll(false);
  }

  public createPreset(
    actor: UserDTO,
    data: {
      category: string;
      language: TemplateLanguage;
      emoji: string;
      title: string;
      subtitle: string;
      type: QuestionType;
      options: QuestionOption[];
    }
  ): PresetQuestionDTO {
    if (!data.title || !data.title.trim()) {
      throw new AppError('عنوان سوال آماده نمی‌تواند خالی باشد.');
    }
    const created = this.presetRepo.create(data);
    this.auditRepo.record({
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'PRESET_CREATED',
      targetType: 'preset_question',
      targetId: String(created.id),
      details: `افزودن سوال آماده: ${created.title}`,
    });
    return created;
  }

  public updatePreset(
    actor: UserDTO,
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
  ): PresetQuestionDTO {
    const updated = this.presetRepo.update(id, data);
    this.auditRepo.record({
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'PRESET_UPDATED',
      targetType: 'preset_question',
      targetId: String(id),
      details: `ویرایش سوال آماده: ${updated.title}`,
    });
    return updated;
  }

  public deletePreset(actor: UserDTO, id: number): void {
    this.presetRepo.deleteById(id);
    this.auditRepo.record({
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'PRESET_DELETED',
      targetType: 'preset_question',
      targetId: String(id),
      details: `حذف سوال آماده شماره ${id}`,
    });
  }
}
