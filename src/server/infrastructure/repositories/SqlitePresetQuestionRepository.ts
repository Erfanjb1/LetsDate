import type Database from 'better-sqlite3';
import type {
  PresetQuestionDTO,
  QuestionOption,
  QuestionType,
  TemplateLanguage,
} from '../../../shared/types/domain';
import type { IPresetQuestionRepository } from '../../domain/interfaces/index';
import { NotFoundError } from '../../domain/errors/AppError';

interface RawPresetRow {
  id: number;
  category: string;
  language: TemplateLanguage;
  emoji: string;
  title: string;
  subtitle: string;
  type: QuestionType;
  options_json: string;
  is_active: number;
  created_at: string;
}

export class SqlitePresetQuestionRepository implements IPresetQuestionRepository {
  constructor(private readonly db: Database.Database) {}

  private toDTO(row: RawPresetRow): PresetQuestionDTO {
    return {
      id: row.id,
      category: row.category,
      language: row.language,
      emoji: row.emoji,
      title: row.title,
      subtitle: row.subtitle,
      type: row.type,
      options: JSON.parse(row.options_json) as QuestionOption[],
      isActive: Boolean(row.is_active),
      createdAt: row.created_at,
    };
  }

  public listAll(activeOnly = false, language?: TemplateLanguage): PresetQuestionDTO[] {
    const conds: string[] = [];
    const params: Array<string | number> = [];
    if (activeOnly) {
      conds.push('is_active = 1');
    }
    if (language) {
      conds.push('language = ?');
      params.push(language);
    }
    const where = conds.length > 0 ? `WHERE ${conds.join(' AND ')}` : '';
    const rows = this.db
      .prepare(`SELECT * FROM preset_questions ${where} ORDER BY id ASC`)
      .all(...params) as RawPresetRow[];
    return rows.map((r) => this.toDTO(r));
  }

  public findById(id: number): PresetQuestionDTO | null {
    const row = this.db
      .prepare(`SELECT * FROM preset_questions WHERE id = ?`)
      .get(id) as RawPresetRow | undefined;
    return row ? this.toDTO(row) : null;
  }

  public create(data: {
    category: string;
    language: TemplateLanguage;
    emoji: string;
    title: string;
    subtitle: string;
    type: QuestionType;
    options: QuestionOption[];
    isActive?: boolean;
  }): PresetQuestionDTO {
    const info = this.db
      .prepare(
        `INSERT INTO preset_questions (category, language, emoji, title, subtitle, type, options_json, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        data.category.trim(),
        data.language,
        data.emoji || '✨',
        data.title.trim(),
        (data.subtitle || '').trim(),
        data.type,
        JSON.stringify(data.options || []),
        data.isActive === false ? 0 : 1
      );
    return this.findById(Number(info.lastInsertRowid))!;
  }

  public update(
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
    const existing = this.findById(id);
    if (!existing) throw new NotFoundError('سوال آماده یافت نشد.');

    this.db
      .prepare(
        `UPDATE preset_questions
         SET category = ?, language = ?, emoji = ?, title = ?, subtitle = ?, type = ?, options_json = ?, is_active = ?
         WHERE id = ?`
      )
      .run(
        data.category ?? existing.category,
        data.language ?? existing.language,
        data.emoji ?? existing.emoji,
        data.title ?? existing.title,
        data.subtitle ?? existing.subtitle,
        data.type ?? existing.type,
        JSON.stringify(data.options ?? existing.options),
        (data.isActive ?? existing.isActive) ? 1 : 0,
        id
      );
    return this.findById(id)!;
  }

  public deleteById(id: number): void {
    this.db.prepare(`DELETE FROM preset_questions WHERE id = ?`).run(id);
  }

  public count(): number {
    const row = this.db.prepare(`SELECT COUNT(*) AS cnt FROM preset_questions`).get() as {
      cnt: number;
    };
    return row.cnt;
  }
}
