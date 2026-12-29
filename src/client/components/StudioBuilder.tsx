import React, { useMemo, useRef, useState } from 'react';
import {
  User,
  ImagePlus,
  Palette,
  Wand2,
  MessageSquareHeart,
  Download,
  Save,
  Trash2,
  Plus,
  Sparkles,
  RotateCcw,
  Smartphone,
  Monitor,
  ChevronDown,
  ChevronUp,
  Check,
  BookOpenCheck,
  Images,
  Music,
  Heart,
} from 'lucide-react';
import type {
  Gender,
  InvitationConfig,
  InvitationProjectDTO,
  PostYesQuestion,
  QuestionType,
  TemplateLanguage,
} from '../../shared/types/domain';
import {
  createDefaultInvitationConfig,
  presetToPostYesQuestion,
} from '../../shared/presets/defaultPresets';
import { BUTTON_MECHANICS } from '../../shared/generator/mechanicStrategies';
import { generateStandaloneInvitationHtml } from '../../shared/generator/standaloneHtmlBuilder';
import {
  OCCASION_TEMPLATES,
  applyOccasionTemplate,
} from '../../shared/presets/occasionTemplates';
import { useAuth } from '../context/AuthContext';
import {
  apiClient,
  compressImageFileToBase64,
  triggerHtmlDownload,
} from '../api/client';

interface StudioBuilderProps {
  activeProjectId: number | null;
  projectTitle: string;
  config: InvitationConfig;
  onChangeConfig: (next: InvitationConfig) => void;
  onChangeTitle: (title: string) => void;
  onProjectSaved: (saved: InvitationProjectDTO) => void;
}

type BuilderStep = 1 | 2 | 3 | 4;

const THEME_FILTERS = [
  { id: 'all', label: 'همه' },
  { id: 'romantic', label: 'رمانتیک' },
  { id: 'luxury', label: 'لوکس' },
  { id: 'dark', label: 'شبانه' },
  { id: 'nature', label: 'طبیعت' },
  { id: 'minimal', label: 'مینیمال' },
];

const THEME_CATEGORY: Record<string, string> = {
  'nasim-classic': 'romantic',
  'lavender-dream': 'romantic',
  'sunset-terracotta': 'romantic',
  'sakura-blossom': 'romantic',
  'velvet-burgundy': 'luxury',
  'royal-champagne': 'luxury',
  'midnight-starlight': 'dark',
  'cyber-romance': 'dark',
  'editorial-noir': 'minimal',
  'emerald-garden': 'nature',
  'ocean-pearl': 'nature',
};

const MAX_GALLERY_PHOTOS = 6;
const MAX_MUSIC_BYTES = 3 * 1024 * 1024;

export const StudioBuilder: React.FC<StudioBuilderProps> = ({
  activeProjectId,
  projectTitle,
  config,
  onChangeConfig,
  onChangeTitle,
  onProjectSaved,
}) => {
  const { themes, presets, settings } = useAuth();
  const [step, setStep] = useState<BuilderStep>(1);
  const [previewDevice, setPreviewDevice] = useState<'mobile' | 'desktop'>('desktop');
  const [previewNonce, setPreviewNonce] = useState(0);
  const [copyAccordionOpen, setCopyAccordionOpen] = useState(false);
  const [presetModalOpen, setPresetModalOpen] = useState(false);
  const [themeFilter, setThemeFilter] = useState('all');
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const senderFileRef = useRef<HTMLInputElement>(null);
  const partnerFileRef = useRef<HTMLInputElement>(null);
  const galleryFileRef = useRef<HTMLInputElement>(null);
  const musicFileRef = useRef<HTMLInputElement>(null);

  const livePreviewHtml = useMemo(() => {
    return generateStandaloneInvitationHtml(config, themes);
  }, [config, themes, previewNonce]);

  const showNotice = (type: 'ok' | 'err', text: string) => {
    setBanner({ type, text });
    setTimeout(() => setBanner(null), 4200);
  };

  const updateField = <K extends keyof InvitationConfig>(
    key: K,
    value: InvitationConfig[K]
  ) => {
    onChangeConfig({ ...config, [key]: value });
  };

  const handleLanguageSwitch = (lang: TemplateLanguage) => {
    if (lang === config.language) return;
    const freshDefaults = createDefaultInvitationConfig(
      lang,
      config.senderGender,
      config.senderName,
      config.partnerName
    );
    onChangeConfig({
      ...freshDefaults,
      senderPhotoBase64: config.senderPhotoBase64,
      partnerPhotoBase64: config.partnerPhotoBase64,
      galleryPhotos: config.galleryPhotos || [],
      musicUrl: config.musicUrl || null,
      musicBase64: config.musicBase64 || null,
      musicName: config.musicName || null,
      noPhotoFallback: config.noPhotoFallback,
      themeId: config.themeId,
      mechanic: config.mechanic,
      occasion: null,
    });
  };

  const handleOccasionSelect = (templateId: string) => {
    const next = applyOccasionTemplate(templateId, config);
    onChangeConfig(next);
    const tpl = OCCASION_TEMPLATES.find((t) => t.id === templateId);
    showNotice('ok', `قالب «${tpl?.titleFa || ''}» اعمال شد؛ حالا می‌توانی همه‌چیز را دلخواه تغییر دهی.`);
  };

  const handleGalleryUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const current = config.galleryPhotos || [];
    const remaining = MAX_GALLERY_PHOTOS - current.length;
    if (remaining <= 0) {
      showNotice('err', `حداکثر ${MAX_GALLERY_PHOTOS} عکس می‌توانی به آلبوم اضافه کنی.`);
      return;
    }
    const selected = Array.from(files).slice(0, remaining);
    try {
      const prepared = await Promise.all(selected.map((file) => compressImageFileToBase64(file, 900)));
      updateField('galleryPhotos', [...current, ...prepared]);
      showNotice(
        'ok',
        selected.length < files.length
          ? `${selected.length} عکس اضافه شد؛ ظرفیت آلبوم تکمیل شد.`
          : `${selected.length} عکس به آلبوم اضافه شد.`
      );
    } catch (err: any) {
      showNotice('err', err?.message || 'خطا در پردازش عکس‌های آلبوم');
    } finally {
      if (galleryFileRef.current) galleryFileRef.current.value = '';
    }
  };

  const removeGalleryPhoto = (index: number) => {
    const next = (config.galleryPhotos || []).filter((_, i) => i !== index);
    updateField('galleryPhotos', next);
  };

  const handleMusicUpload = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('audio/')) {
      showNotice('err', 'لطفاً یک فایل صوتی معتبر انتخاب کن.');
      return;
    }
    if (file.size > MAX_MUSIC_BYTES) {
      showNotice('err', 'حجم فایل موسیقی باید کمتر از ۳ مگابایت باشد.');
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => showNotice('err', 'خطا در خواندن فایل موسیقی.');
    reader.onload = () => {
      onChangeConfig({
        ...config,
        musicBase64: String(reader.result),
        musicName: file.name,
        musicUrl: '',
      });
      showNotice('ok', 'موسیقی پس‌زمینه اضافه شد.');
    };
    reader.readAsDataURL(file);
    if (musicFileRef.current) musicFileRef.current.value = '';
  };

  const handleMusicUrlChange = (value: string) => {
    const trimmed = value.trim();
    onChangeConfig({
      ...config,
      musicUrl: value,
      musicBase64: trimmed ? null : config.musicBase64,
      musicName: trimmed ? null : config.musicName,
    });
  };

  const removeMusic = () => {
    onChangeConfig({
      ...config,
      musicUrl: '',
      musicBase64: null,
      musicName: null,
    });
  };

  const handlePhotoUpload = async (
    target: 'senderPhotoBase64' | 'partnerPhotoBase64',
    file?: File
  ) => {
    if (!file) return;
    try {
      const base64 = await compressImageFileToBase64(file, 640);
      updateField(target, base64);
      showNotice('ok', 'عکس انتخاب و آماده شد.');
    } catch (err: any) {
      showNotice('err', err?.message || 'خطا در پردازش عکس');
    }
  };

  // Questions Management
  const addCustomQuestion = (type: QuestionType = 'single') => {
    if (config.questions.length >= settings.maxQuestionsPerProject) {
      showNotice(
        'err',
        `حداکثر ${settings.maxQuestionsPerProject} سوال در هر دعوت‌نامه قابل افزودن است.`
      );
      return;
    }
    const isFa = config.language === 'fa';
    const newQ: PostYesQuestion = {
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      emoji: type === 'text' ? '💌' : '✨',
      title: isFa ? 'سوال جدید من برای قرارمون؟' : 'What would make our date extra special?',
      subtitle: isFa ? 'یکی از گزینه‌های زیر رو انتخاب کن' : 'Pick your favorite option',
      type,
      required: true,
      options:
        type === 'text'
          ? []
          : [
              {
                id: `opt-1-${Date.now()}`,
                emoji: '🌸',
                label: isFa ? 'گزینه اول' : 'Option One',
              },
              {
                id: `opt-2-${Date.now()}`,
                emoji: '💖',
                label: isFa ? 'گزینه دوم' : 'Option Two',
              },
            ],
    };
    updateField('questions', [...config.questions, newQ]);
  };

  const addFromPreset = (presetId: number) => {
    const found = presets.find((p) => p.id === presetId);
    if (!found) return;
    if (config.questions.length >= settings.maxQuestionsPerProject) {
      showNotice('err', `به سقف مجاز سوالات (${settings.maxQuestionsPerProject}) رسیده‌اید.`);
      return;
    }
    const converted = presetToPostYesQuestion(found);
    updateField('questions', [...config.questions, converted]);
    setPresetModalOpen(false);
    showNotice('ok', `سوال «${found.title}» اضافه شد ✨`);
  };

  const updateQuestion = (qIndex: number, partial: Partial<PostYesQuestion>) => {
    const next = config.questions.map((q, idx) => (idx === qIndex ? { ...q, ...partial } : q));
    updateField('questions', next);
  };

  const removeQuestion = (qIndex: number) => {
    updateField(
      'questions',
      config.questions.filter((_, idx) => idx !== qIndex)
    );
  };

  const moveQuestion = (qIndex: number, dir: -1 | 1) => {
    const targetIdx = qIndex + dir;
    if (targetIdx < 0 || targetIdx >= config.questions.length) return;
    const copy = [...config.questions];
    const [moved] = copy.splice(qIndex, 1);
    copy.splice(targetIdx, 0, moved);
    updateField('questions', copy);
  };

  const handleSaveToAccount = async () => {
    setSaving(true);
    try {
      const res = await apiClient.saveProject({
        id: activeProjectId || undefined,
        title: projectTitle || `دعوت‌نامه برای ${config.partnerName}`,
        config,
      });
      onProjectSaved(res.project);
      showNotice('ok', 'دعوت‌نامه در حساب شما ذخیره شد.');
    } catch (err: any) {
      showNotice('err', err?.message || 'خطا در ذخیره پروژه');
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadStandaloneHtml = async () => {
    setExporting(true);
    try {
      const saved = await apiClient.saveProject({
        id: activeProjectId || undefined,
        title: projectTitle || `دعوت‌نامه برای ${config.partnerName}`,
        config,
      });
      onProjectSaved(saved.project);

      const exported = await apiClient.exportHtml({
        projectId: saved.project.id,
        config,
      });
      triggerHtmlDownload(exported.filename, exported.html);
      showNotice('ok', 'فایل دعوت‌نامه آماده شد و دانلود شد.');
    } catch (err: any) {
      showNotice('err', err?.message || 'خطا در تولید فایل HTML');
    } finally {
      setExporting(false);
    }
  };

  const stepTabs: Array<{ id: BuilderStep; label: string; icon: React.ReactNode }> = [
    { id: 1, label: '۱. مشخصات', icon: <User className="w-4 h-4" /> },
    { id: 2, label: '۲. تم', icon: <Palette className="w-4 h-4" /> },
    { id: 3, label: '۳. دکمه «نه»', icon: <Wand2 className="w-4 h-4" /> },
    {
      id: 4,
      label: `۴. سوال‌ها (${config.questions.length})`,
      icon: <MessageSquareHeart className="w-4 h-4" />,
    },
  ];

  const matchingPresets = presets.filter((p) => p.language === config.language);
  const otherPresets = presets.filter((p) => p.language !== config.language);
  const filteredThemes = themes.filter(
    (t) => themeFilter === 'all' || THEME_CATEGORY[t.id] === themeFilter
  );

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6">
      {/* Top Action Bar */}
      <div className="bg-white rounded-3xl p-4 sm:p-5 shadow-sm border border-sand-300 mb-6 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <div className="flex-1 flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex-1 max-w-sm">
            <label className="block text-[11px] font-bold text-sage-600 mb-1">
              نام دعوت‌نامه (فقط در حساب شما نمایش داده می‌شود)
            </label>
            <input
              type="text"
              value={projectTitle}
              onChange={(e) => onChangeTitle(e.target.value)}
              placeholder={`مثلاً: دعوت‌نامه برای ${config.partnerName || 'سارا'}`}
              className="w-full px-3.5 py-2 rounded-xl bg-sand-50 border border-sage/40 focus:border-burgundy focus:bg-white text-sm font-bold text-burgundy-900 outline-none"
            />
            <p className="text-[10px] text-sage-600 mt-1.5">
              پیش‌نویس به‌صورت خودکار در مرورگر ذخیره می‌شود.
            </p>
          </div>
          {activeProjectId && (
            <span className="inline-flex self-start sm:self-end items-center gap-1 px-3 py-2 rounded-xl bg-sand-100 text-burgundy text-xs font-bold border border-sand-300">
              <Check className="w-3.5 h-3.5" />
              <span>در حال ویرایش دعوت‌نامه</span>
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={saving}
            onClick={handleSaveToAccount}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-sand-200 hover:bg-sand-300 text-burgundy font-bold text-xs sm:text-sm border border-sand-400/50 transition disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'در حال ذخیره...' : 'ذخیره در حساب'}</span>
          </button>

          <button
            type="button"
            disabled={exporting}
            onClick={handleDownloadStandaloneHtml}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-burgundy hover:bg-burgundy-600 text-sand-50 font-extrabold text-xs sm:text-sm shadow-lg shadow-burgundy/20 transition disabled:opacity-60"
          >
            <Download className="w-4 h-4" />
            <span>{exporting ? 'در حال آماده‌سازی...' : 'دریافت فایل HTML'}</span>
          </button>
        </div>
      </div>

      {banner && (
        <div
          className={`mb-5 p-3.5 rounded-2xl text-sm font-bold flex items-center justify-between shadow-sm ${
            banner.type === 'ok'
              ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
              : 'bg-burgundy-50 text-burgundy border border-burgundy/25'
          }`}
        >
          <span>{banner.text}</span>
        </div>
      )}

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Right Column: 4-Step Controls (7 cols on lg) */}
        <div className="lg:col-span-7 bg-white rounded-3xl shadow-sm border border-sand-300 overflow-hidden">
          {/* Stepper Header */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-2.5 bg-sand-100 border-b border-sand-300">
            {stepTabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setStep(t.id)}
                className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-2xl text-xs font-extrabold transition ${
                  step === t.id
                    ? 'bg-burgundy text-sand-50 shadow-sm'
                    : 'text-burgundy-800 hover:bg-sand-200/80'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            ))}
          </div>

          <div className="p-5 sm:p-7">
            {/* STEP 1: GENDER, NAMES & OPTIONAL PHOTOS */}
            {step === 1 && (
              <div className="space-y-6">
                <div>
                  <div className="text-[11px] font-bold text-burgundy/70 mb-1">مرحله ۱ از ۴</div>
                  <h2 className="text-lg font-black text-burgundy mb-1">مشخصات و عکس‌ها</h2>
                  <p className="text-xs text-sage-600 leading-relaxed">
                    نام‌ها را وارد کن و اگر دوست داشتی عکس اضافه کن؛ همه‌چیز را همین‌جا در
                    پیش‌نمایش می‌بینی.
                  </p>
                </div>

                {/* Occasion templates */}
                <div className="p-4 rounded-2xl bg-sand-50 border border-sand-200">
                  <div className="mb-3">
                    <h3 className="text-sm font-extrabold text-burgundy flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4" />
                      <span>شروع سریع با یک قالب آماده</span>
                    </h3>
                    <p className="text-[11px] text-sage-600 mt-1">
                      یکی را انتخاب کن تا متن‌ها، تم و سوال‌هایش اعمال شود؛ بعد می‌توانی همه را
                      ویرایش کنی.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                    {OCCASION_TEMPLATES.map((tpl) => {
                      const selected = config.occasion === tpl.id;
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => handleOccasionSelect(tpl.id)}
                          className={`text-right p-3 rounded-2xl border-2 transition ${
                            selected
                              ? 'border-burgundy bg-white shadow-sm'
                              : 'border-sand-200 bg-white/70 hover:border-sage'
                          }`}
                        >
                          <div className="text-xl mb-1">{tpl.emoji}</div>
                          <div className="text-xs font-extrabold text-burgundy-900">
                            {tpl.titleFa}
                          </div>
                          <div className="text-[10px] text-sage-600 leading-relaxed mt-0.5">
                            {tpl.subtitleFa}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Gender & Output Language */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-sand-50 border border-sand-200">
                  <div>
                    <label className="block text-xs font-extrabold text-burgundy mb-2">
                      جنسیت شما
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'male', label: 'آقا 🙋‍♂️' },
                          { id: 'female', label: 'خانم 🙋‍♀️' },
                          { id: 'other', label: 'سایر ✨' },
                        ] as const
                      ).map((g) => (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => updateField('senderGender', g.id)}
                          className={`py-2.5 rounded-xl text-xs font-bold border transition ${
                            config.senderGender === g.id
                              ? 'bg-burgundy text-sand-50 border-burgundy shadow-sm'
                              : 'bg-white text-burgundy-900 border-sage/40 hover:bg-sand-100'
                          }`}
                        >
                          {g.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-burgundy mb-2">
                      زبان دعوت‌نامه
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => handleLanguageSwitch('fa')}
                        className={`py-2.5 rounded-xl text-xs font-bold border transition ${
                          config.language === 'fa'
                            ? 'bg-burgundy text-sand-50 border-burgundy shadow-sm'
                            : 'bg-white text-burgundy-900 border-sage/40 hover:bg-sand-100'
                        }`}
                      >
                        فارسی
                      </button>
                      <button
                        type="button"
                        onClick={() => handleLanguageSwitch('en')}
                        className={`py-2.5 rounded-xl text-xs font-bold border transition ${
                          config.language === 'en'
                            ? 'bg-burgundy text-sand-50 border-burgundy shadow-sm'
                            : 'bg-white text-burgundy-900 border-sage/40 hover:bg-sand-100'
                        }`}
                      >
English
                      </button>
                    </div>
                  </div>
                </div>

                {/* Names */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-extrabold text-burgundy mb-1.5">
                      نام شما (دعوت‌کننده)
                    </label>
                    <input
                      type="text"
                      value={config.senderName}
                      onChange={(e) => updateField('senderName', e.target.value)}
                      placeholder={config.language === 'fa' ? 'مثلاً: امین' : 'e.g. Amin'}
                      className="w-full px-4 py-3 rounded-xl bg-sand-50 border border-sage/40 focus:border-burgundy focus:bg-white text-sm font-bold outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold text-burgundy mb-1.5">
                      نام طرف مقابل
                    </label>
                    <input
                      type="text"
                      value={config.partnerName}
                      onChange={(e) => updateField('partnerName', e.target.value)}
                      placeholder={config.language === 'fa' ? 'مثلاً: سارا' : 'e.g. Sara'}
                      className="w-full px-4 py-3 rounded-xl bg-sand-50 border border-sage/40 focus:border-burgundy focus:bg-white text-sm font-bold outline-none"
                    />
                  </div>
                </div>

                {/* Optional Photos */}
                <div className="p-4 sm:p-5 rounded-2xl bg-sand-50 border border-sand-300">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div>
                      <h3 className="text-sm font-extrabold text-burgundy">عکس‌ها (اختیاری)</h3>
                      <p className="text-xs text-sage-600">
                        می‌توانی عکس هر دو نفر، فقط یکی، یا هیچ‌کدام را نگذاری.
                      </p>
                    </div>
                    {!config.senderPhotoBase64 && !config.partnerPhotoBase64 && (
                      <select
                        value={config.noPhotoFallback}
                        onChange={(e) =>
                          updateField(
                            'noPhotoFallback',
                            e.target.value as 'monogram' | 'minimal-heart'
                          )
                        }
                        className="px-3 py-1.5 rounded-xl bg-white border border-sage/40 text-xs font-bold text-burgundy"
                      >
                        <option value="monogram">بدون عکس: حرف اول اسم</option>
                        <option value="minimal-heart">بدون عکس: قلب مینیمال</option>
                      </select>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Sender Photo Box */}
                    <div className="p-3.5 rounded-2xl bg-white border border-dashed border-sage/60 flex items-center gap-3.5">
                      {config.senderPhotoBase64 ? (
                        <img
                          src={config.senderPhotoBase64}
                          alt="Sender"
                          className="w-16 h-20 rounded-xl object-cover border-2 border-sand shrink-0"
                        />
                      ) : (
                        <div className="w-16 h-20 rounded-xl bg-sand-100 flex items-center justify-center text-sage-600 shrink-0">
                          <ImagePlus className="w-6 h-6" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-extrabold text-burgundy truncate">
                          عکس شما ({config.senderName || 'اختیاری'})
                        </div>
                        <div className="text-[11px] text-sage-600 mb-2">
                          در فایل خروجی نمایش داده می‌شود
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            ref={senderFileRef}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) =>
                              handlePhotoUpload('senderPhotoBase64', e.target.files?.[0])
                            }
                          />
                          <button
                            type="button"
                            onClick={() => senderFileRef.current?.click()}
                            className="px-3 py-1.5 rounded-lg bg-burgundy text-sand-50 text-xs font-bold"
                          >
                            {config.senderPhotoBase64 ? 'تغییر عکس' : 'انتخاب عکس'}
                          </button>
                          {config.senderPhotoBase64 && (
                            <button
                              type="button"
                              onClick={() => updateField('senderPhotoBase64', null)}
                              className="p-1.5 rounded-lg bg-burgundy-50 text-burgundy hover:bg-burgundy-100"
                              title="حذف عکس"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Partner Photo Box */}
                    <div className="p-3.5 rounded-2xl bg-white border border-dashed border-sage/60 flex items-center gap-3.5">
                      {config.partnerPhotoBase64 ? (
                        <img
                          src={config.partnerPhotoBase64}
                          alt="Partner"
                          className="w-16 h-20 rounded-xl object-cover border-2 border-sand shrink-0"
                        />
                      ) : (
                        <div className="w-16 h-20 rounded-xl bg-sand-100 flex items-center justify-center text-sage-600 shrink-0">
                          <ImagePlus className="w-6 h-6" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-extrabold text-burgundy truncate">
                          عکس طرف مقابل ({config.partnerName || 'اختیاری'})
                        </div>
                        <div className="text-[11px] text-sage-600 mb-2">
                          در فایل خروجی نمایش داده می‌شود
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            ref={partnerFileRef}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) =>
                              handlePhotoUpload('partnerPhotoBase64', e.target.files?.[0])
                            }
                          />
                          <button
                            type="button"
                            onClick={() => partnerFileRef.current?.click()}
                            className="px-3 py-1.5 rounded-lg bg-burgundy text-sand-50 text-xs font-bold"
                          >
                            {config.partnerPhotoBase64 ? 'تغییر عکس' : 'انتخاب عکس'}
                          </button>
                          {config.partnerPhotoBase64 && (
                            <button
                              type="button"
                              onClick={() => updateField('partnerPhotoBase64', null)}
                              className="p-1.5 rounded-lg bg-burgundy-50 text-burgundy hover:bg-burgundy-100"
                              title="حذف عکس"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Photo album */}
                <div className="p-4 sm:p-5 rounded-2xl bg-sand-50 border border-sand-300">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div>
                      <h3 className="text-sm font-extrabold text-burgundy flex items-center gap-1.5">
                        <Images className="w-4 h-4" />
                        <span>آلبوم عکس (اختیاری)</span>
                      </h3>
                      <p className="text-xs text-sage-600 mt-1">
                        تا {MAX_GALLERY_PHOTOS} عکس برای نمایش کنار دعوت‌نامه
                      </p>
                    </div>
                    <span className="text-[11px] font-bold text-sage-600">
                      {(config.galleryPhotos || []).length} / {MAX_GALLERY_PHOTOS}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
                    {(config.galleryPhotos || []).map((photo, idx) => (
                      <div key={idx} className="relative group">
                        <img
                          src={photo}
                          alt={`آلبوم ${idx + 1}`}
                          className="w-full aspect-square object-cover rounded-xl border-2 border-sand shadow-sm"
                        />
                        <button
                          type="button"
                          onClick={() => removeGalleryPhoto(idx)}
                          className="absolute top-1.5 left-1.5 p-1 rounded-lg bg-white/90 text-burgundy hover:bg-burgundy hover:text-sand-50 shadow"
                          title="حذف عکس"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                    {(config.galleryPhotos || []).length < MAX_GALLERY_PHOTOS && (
                      <button
                        type="button"
                        onClick={() => galleryFileRef.current?.click()}
                        className="aspect-square rounded-xl border-2 border-dashed border-sage/60 bg-white hover:border-burgundy hover:bg-sand-100 flex flex-col items-center justify-center gap-1 text-sage-600 hover:text-burgundy transition"
                      >
                        <ImagePlus className="w-5 h-5" />
                        <span className="text-[10px] font-bold">افزودن عکس</span>
                      </button>
                    )}
                  </div>
                  <input
                    ref={galleryFileRef}
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => handleGalleryUpload(e.target.files)}
                  />
                </div>

                {/* Background music */}
                <div className="p-4 sm:p-5 rounded-2xl bg-sand-50 border border-sand-300 space-y-3">
                  <div>
                    <h3 className="text-sm font-extrabold text-burgundy flex items-center gap-1.5">
                      <Music className="w-4 h-4" />
                      <span>موسیقی پس‌زمینه (اختیاری)</span>
                    </h3>
                    <p className="text-xs text-sage-600 mt-1 leading-relaxed">
                      یک فایل کوتاه (حداکثر ۳ مگابایت) یا لینک مستقیم آهنگ بگذار؛ با اولین لمس
                      مخاطب پخش می‌شود و دکمه 🎵 برای قطع/پخش دارد.
                    </p>
                  </div>
                  {(config.musicBase64 || config.musicUrl) && (
                    <div className="p-3 rounded-xl bg-white border border-sand-200 space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs font-bold text-burgundy">
                        <span className="truncate" dir="ltr">
                          {config.musicName || config.musicUrl}
                        </span>
                        <button
                          type="button"
                          onClick={removeMusic}
                          className="p-1.5 rounded-lg bg-burgundy-50 text-burgundy hover:bg-burgundy-100 shrink-0"
                          title="حذف موسیقی"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <audio
                        controls
                        src={config.musicBase64 || config.musicUrl || undefined}
                        className="w-full h-9"
                      />
                    </div>
                  )}
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      ref={musicFileRef}
                      type="file"
                      accept="audio/*"
                      className="hidden"
                      onChange={(e) => handleMusicUpload(e.target.files?.[0])}
                    />
                    <button
                      type="button"
                      onClick={() => musicFileRef.current?.click()}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-burgundy text-sand-50 text-xs font-bold hover:bg-burgundy-600 transition shrink-0"
                    >
                      <Music className="w-3.5 h-3.5" />
                      <span>انتخاب فایل صوتی</span>
                    </button>
                    <input
                      type="url"
                      dir="ltr"
                      value={config.musicUrl || ''}
                      onChange={(e) => handleMusicUrlChange(e.target.value)}
                      placeholder="یا لینک مستقیم آهنگ: https://...mp3"
                      className="flex-1 px-3.5 py-2.5 rounded-xl bg-white border border-sage/40 focus:border-burgundy outline-none text-xs text-left"
                    />
                  </div>
                </div>

                {/* Optional Text Customization Accordion */}
                <div className="rounded-2xl border border-sage/35 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setCopyAccordionOpen(!copyAccordionOpen)}
                    className="w-full px-4 py-3.5 bg-sand-100/70 flex items-center justify-between text-xs font-extrabold text-burgundy"
                  >
                    <span>شخصی‌سازی متن‌ها (اختیاری) — متن‌های پیش‌فرض آماده‌اند</span>
                    {copyAccordionOpen ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </button>

                  {copyAccordionOpen && (
                    <div className="p-4 space-y-3.5 bg-white">
                      <div>
                        <label className="block text-[11px] font-bold text-sage-700 mb-1">
                          تیتر اصلی (از {'{partner}'} برای جایگذاری خودکار نام طرف مقابل استفاده
                          کنید)
                        </label>
                        <input
                          type="text"
                          value={config.headline}
                          onChange={(e) => updateField('headline', e.target.value)}
                          className="w-full px-3.5 py-2 rounded-xl bg-sand-50 border border-sage/40 text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-sage-700 mb-1">
                          متن احساسی دعوت‌نامه
                        </label>
                        <textarea
                          rows={3}
                          value={config.description}
                          onChange={(e) => updateField('description', e.target.value)}
                          className="w-full px-3.5 py-2 rounded-xl bg-sand-50 border border-sage/40 text-sm"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-bold text-sage-700 mb-1">
                            متن دکمه بله
                          </label>
                          <input
                            type="text"
                            value={config.yesButtonText}
                            onChange={(e) => updateField('yesButtonText', e.target.value)}
                            className="w-full px-3.5 py-2 rounded-xl bg-sand-50 border border-sage/40 text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-sage-700 mb-1">
                            متن اولیه دکمه نه
                          </label>
                          <input
                            type="text"
                            value={config.noButtonText}
                            onChange={(e) => updateField('noButtonText', e.target.value)}
                            className="w-full px-3.5 py-2 rounded-xl bg-sand-50 border border-sage/40 text-sm"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="px-6 py-3 rounded-xl bg-burgundy text-sand-50 text-sm font-bold shadow"
                  >
                    مرحله بعد: انتخاب تم
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: 11 THEMES GALLERY */}
            {step === 2 && (
              <div className="space-y-5">
                <div>
                  <div className="text-[11px] font-bold text-burgundy/70 mb-1">مرحله ۲ از ۴</div>
                  <h2 className="text-lg font-black text-burgundy mb-1">تم ظاهری</h2>
                  <p className="text-xs text-sage-600 leading-relaxed">
                    ظاهر دعوت‌نامه‌ات را انتخاب کن؛ تغییرات فوراً در پیش‌نمایش اعمال می‌شود.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {THEME_FILTERS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setThemeFilter(f.id)}
                      className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold border transition ${
                        themeFilter === f.id
                          ? 'bg-burgundy text-sand-50 border-burgundy shadow-sm'
                          : 'bg-white text-burgundy-800 border-sand-300 hover:bg-sand-100'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {filteredThemes.map((t) => {
                    const selected = config.themeId === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => updateField('themeId', t.id)}
                        className={`text-right p-3.5 rounded-2xl border-2 transition relative flex flex-col justify-between gap-3 ${
                          selected
                            ? 'border-burgundy bg-sand-100/80 shadow-md'
                            : 'border-sand-200 bg-sand-50/40 hover:border-sage'
                        }`}
                      >
                        {/* Mini live-style preview of this theme */}
                        <div
                          className="w-full rounded-2xl p-2.5 border overflow-hidden"
                          style={{ background: t.bgGradient, borderColor: t.cardBorder }}
                        >
                          <div
                            className="rounded-xl p-3 border text-center"
                            style={{
                              background: t.cardBg,
                              borderColor: t.cardBorder,
                              boxShadow: t.cardShadow,
                            }}
                          >
                            <div
                              className="text-[10px] font-black leading-snug"
                              style={{ color: t.textMain }}
                            >
                              یه سؤال خیلی خاص
                            </div>
                            <div
                              className="text-[9px] mt-1 leading-relaxed"
                              style={{ color: t.textMuted }}
                            >
                              افتخار یه قرار عاشقانه رو به من می‌دی؟
                            </div>
                            <div className="flex items-center justify-center gap-1.5 mt-2">
                              <span
                                className="text-[8px] font-bold px-2.5 py-1 rounded-full text-white"
                                style={{ background: t.primaryGradient }}
                              >
                                بله 💖
                              </span>
                              <span
                                className="text-[8px] font-bold px-2 py-1 rounded-full"
                                style={{
                                  background: t.cardBg,
                                  color: t.textMuted,
                                  border: `1px solid ${t.cardBorder}`,
                                }}
                              >
                                نه 🙈
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-start justify-between gap-2 w-full">
                          <div className="flex items-center gap-2">
                            <span className="text-2xl">{t.badgeEmoji}</span>
                            <div>
                              <div className="text-sm font-extrabold text-burgundy-900">
                                {t.nameFa}
                              </div>
                              <div className="text-[11px] text-sage-600 font-medium">
                                {t.nameEn}
                              </div>
                            </div>
                          </div>
                          {selected && (
                            <span className="w-6 h-6 rounded-full bg-burgundy text-sand-50 flex items-center justify-center shrink-0">
                              <Check className="w-3.5 h-3.5" />
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-sage-700 leading-relaxed">{t.descriptionFa}</p>

                        <div className="flex items-center justify-between pt-1">
                          <div className="flex items-center gap-1.5" dir="ltr">
                            {t.previewSwatches.map((hex, idx) => (
                              <span
                                key={idx}
                                className="w-5 h-5 rounded-full border border-black/15 shadow-inner"
                                style={{ background: hex }}
                              />
                            ))}
                          </div>
                          <span className="text-[11px] font-bold text-burgundy">
                            {t.isDark ? 'تیره' : 'روشن'}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="flex justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="px-5 py-2.5 rounded-xl bg-sand-200 text-burgundy text-xs font-bold"
                  >
                    مرحله قبل
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="px-6 py-3 rounded-xl bg-burgundy text-sand-50 text-sm font-bold shadow"
                  >
                    مرحله بعد: دکمه «نه»
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: PLAYFUL "NO" BUTTON MECHANICS */}
            {step === 3 && (
              <div className="space-y-5">
                <div>
                  <div className="text-[11px] font-bold text-burgundy/70 mb-1">مرحله ۳ از ۴</div>
                  <h2 className="text-lg font-black text-burgundy mb-1">دکمه «نه»</h2>
                  <p className="text-xs text-sage-600 leading-relaxed">
                    یک رفتار برای دکمه «نه» انتخاب کن و همان لحظه در پیش‌نمایش امتحانش کن.
                  </p>
                </div>

                <div className="space-y-3">
                  {BUTTON_MECHANICS.map((m) => {
                    const selected = config.mechanic === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          updateField('mechanic', m.id);
                          setPreviewNonce((n) => n + 1);
                        }}
                        className={`w-full text-right p-4 rounded-2xl border-2 transition flex items-start gap-3.5 ${
                          selected
                            ? 'border-burgundy bg-sand-100/85 shadow-md'
                            : 'border-sand-200 bg-sand-50/50 hover:border-sage'
                        }`}
                      >
                        <div className="w-12 h-12 rounded-2xl bg-white border border-sand-300 flex items-center justify-center text-2xl shrink-0 shadow-sm">
                          {m.emoji}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="font-extrabold text-sm text-burgundy-900">
                              {m.titleFa}
                            </span>
                            <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-burgundy/10 text-burgundy font-bold">
                              {m.badgeFa}
                            </span>
                          </div>
                          <p className="text-xs text-sage-700 leading-relaxed">
                            {m.descriptionFa}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="flex justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="px-5 py-2.5 rounded-xl bg-sand-200 text-burgundy text-xs font-bold"
                  >
                    مرحله قبل
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(4)}
                    className="px-6 py-3 rounded-xl bg-burgundy text-sand-50 text-sm font-bold shadow"
                  >
                    مرحله بعد: سوال‌ها
                  </button>
                </div>
              </div>
            )}

            {/* STEP 4: POST-YES INTERACTIVE QUESTIONS & VENUE BUILDER */}
            {step === 4 && (
              <div className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-bold text-burgundy/70 mb-1">مرحله ۴ از ۴</div>
                    <h2 className="text-lg font-black text-burgundy mb-1">
                      سوال‌های بعد از «بله»
                    </h2>
                    <p className="text-xs text-sage-600 leading-relaxed">
                      اگر دوست داری چند سوال برای قرارتان اضافه کن (مکان، زمان، خوراکی و...).
                      پاسخ‌ها در پایان روی بلیت قرار ثبت می‌شوند.
                    </p>
                  </div>
                </div>

                {/* Action Buttons: Ready-made Bank + Custom Question */}
                <div className="flex flex-wrap gap-2.5 p-3.5 rounded-2xl bg-sand-100 border border-sand-300">
                  <button
                    type="button"
                    onClick={() => setPresetModalOpen(true)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-burgundy text-sand-50 text-xs font-extrabold shadow-sm hover:bg-burgundy-600 transition"
                  >
                    <BookOpenCheck className="w-4 h-4" />
                    <span>انتخاب از سوال‌های آماده</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => addCustomQuestion('single')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white text-burgundy border border-burgundy/25 text-xs font-bold hover:bg-sand-50 transition"
                  >
                    <Plus className="w-4 h-4" />
                    <span>سوال چهارگزینه‌ای</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => addCustomQuestion('text')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white text-burgundy-900 border border-sage/40 text-xs font-bold hover:bg-sand-50 transition"
                  >
                    <Plus className="w-4 h-4" />
                    <span>سوال متنی</span>
                  </button>
                </div>

                {/* Questions List */}
                {config.questions.length === 0 ? (
                  <div className="p-8 text-center rounded-2xl bg-sand-50 border border-dashed border-sage/50">
                    <Sparkles className="w-8 h-8 text-burgundy mx-auto mb-2 opacity-75" />
                    <div className="text-sm font-bold text-burgundy mb-1">
                      هنوز سوالی اضافه نکرده‌ای
                    </div>
                    <p className="text-xs text-sage-600 leading-relaxed">
                      بدون سوال هم دعوت‌نامه کار می‌کند؛ بعد از «بله» مستقیم صفحه جشن و بلیت قرار
                      باز می‌شود. برای اضافه کردن سوال از دکمه‌های بالا استفاده کن.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {config.questions.map((q, qIdx) => (
                      <div
                        key={q.id}
                        className="p-4 rounded-2xl bg-sand-50/75 border border-sand-300 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-burgundy text-sand-50 text-[11px] font-bold">
                            سوال {qIdx + 1}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={qIdx === 0}
                              onClick={() => moveQuestion(qIdx, -1)}
                              className="p-1.5 rounded-lg bg-white border border-sage/30 text-burgundy disabled:opacity-35"
                              title="انتقال به بالا"
                            >
                              <ChevronUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={qIdx === config.questions.length - 1}
                              onClick={() => moveQuestion(qIdx, 1)}
                              className="p-1.5 rounded-lg bg-white border border-sage/30 text-burgundy disabled:opacity-35"
                              title="انتقال به پایین"
                            >
                              <ChevronDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeQuestion(qIdx)}
                              className="p-1.5 rounded-lg bg-burgundy-50 text-burgundy hover:bg-burgundy-100"
                              title="حذف سوال"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-12 gap-2">
                          <div className="col-span-2 sm:col-span-2">
                            <label className="block text-[10px] font-bold text-sage-600 mb-1">
                              ایموجی
                            </label>
                            <input
                              type="text"
                              value={q.emoji}
                              onChange={(e) =>
                                updateQuestion(qIdx, { emoji: e.target.value })
                              }
                              className="w-full px-2 py-2 rounded-xl bg-white border border-sage/40 text-center text-base"
                            />
                          </div>
                          <div className="col-span-10 sm:col-span-7">
                            <label className="block text-[10px] font-bold text-sage-600 mb-1">
                              متن سوال
                            </label>
                            <input
                              type="text"
                              value={q.title}
                              onChange={(e) =>
                                updateQuestion(qIdx, { title: e.target.value })
                              }
                              className="w-full px-3 py-2 rounded-xl bg-white border border-sage/40 text-xs font-bold"
                            />
                          </div>
                          <div className="col-span-12 sm:col-span-3">
                            <label className="block text-[10px] font-bold text-sage-600 mb-1">
                              نوع پاسخ
                            </label>
                            <select
                              value={q.type}
                              onChange={(e) => {
                                const nextType = e.target.value as QuestionType;
                                updateQuestion(qIdx, {
                                  type: nextType,
                                  options:
                                    nextType === 'text'
                                      ? []
                                      : q.options.length > 0
                                      ? q.options
                                      : [
                                          { id: `o1-${Date.now()}`, emoji: '✨', label: 'گزینه ۱' },
                                          { id: `o2-${Date.now()}`, emoji: '💖', label: 'گزینه ۲' },
                                        ],
                                });
                              }}
                              className="w-full px-2.5 py-2 rounded-xl bg-white border border-sage/40 text-xs font-bold text-burgundy"
                            >
                              <option value="single">تک‌انتخابی</option>
                              <option value="multiple">چندانتخابی</option>
                              <option value="text">متنی کوتاه</option>
                            </select>
                          </div>
                        </div>

                        {q.type !== 'text' && (
                          <div className="space-y-2 pt-1">
                            <div className="text-[11px] font-bold text-burgundy-800">
                              گزینه‌های قابل انتخاب توسط طرف مقابل:
                            </div>
                            {q.options.map((opt, oIdx) => (
                              <div key={opt.id} className="flex items-center gap-2">
                                <input
                                  type="text"
                                  value={opt.emoji}
                                  onChange={(e) => {
                                    const nextOpts = q.options.map((item, i) =>
                                      i === oIdx ? { ...item, emoji: e.target.value } : item
                                    );
                                    updateQuestion(qIdx, { options: nextOpts });
                                  }}
                                  className="w-11 px-2 py-1.5 rounded-lg bg-white border border-sage/40 text-center text-sm"
                                />
                                <input
                                  type="text"
                                  value={opt.label}
                                  onChange={(e) => {
                                    const nextOpts = q.options.map((item, i) =>
                                      i === oIdx ? { ...item, label: e.target.value } : item
                                    );
                                    updateQuestion(qIdx, { options: nextOpts });
                                  }}
                                  className="flex-1 px-3 py-1.5 rounded-lg bg-white border border-sage/40 text-xs font-semibold"
                                />
                                {q.options.length > 2 && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      updateQuestion(qIdx, {
                                        options: q.options.filter((_, i) => i !== oIdx),
                                      });
                                    }}
                                    className="p-1.5 rounded-lg text-burgundy hover:bg-burgundy-50"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            ))}
                            <button
                              type="button"
                              onClick={() => {
                                updateQuestion(qIdx, {
                                  options: [
                                    ...q.options,
                                    {
                                      id: `opt-${Date.now()}`,
                                      emoji: '✨',
                                      label:
                                        config.language === 'fa' ? 'گزینه جدید' : 'New Option',
                                    },
                                  ],
                                });
                              }}
                              className="text-xs font-bold text-burgundy hover:underline inline-flex items-center gap-1 pt-1"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>افزودن گزینه بیشتر</span>
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-sand-200">
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="px-5 py-2.5 rounded-xl bg-sand-200 text-burgundy text-xs font-bold"
                  >
                    مرحله قبل
                  </button>

                  <button
                    type="button"
                    disabled={exporting}
                    onClick={handleDownloadStandaloneHtml}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-burgundy text-sand-50 text-sm font-extrabold shadow-lg"
                  >
                    <Download className="w-4 h-4" />
                    <span>دریافت فایل HTML</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Left Column: Live Interactive Preview (5 cols on lg) */}
        <div className="lg:col-span-5 lg:sticky lg:top-20">
          <div className="bg-white rounded-3xl shadow-sm border border-sand-300 overflow-hidden">
            <div className="px-4 py-3 bg-burgundy text-sand-50 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-xs font-extrabold">پیش‌نمایش زنده</span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPreviewDevice('desktop')}
                  className={`p-1.5 rounded-lg transition ${
                    previewDevice === 'desktop'
                      ? 'bg-sand text-burgundy'
                      : 'text-sand-200 hover:bg-white/10'
                  }`}
                  title="نمای دسکتاپ"
                >
                  <Monitor className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDevice('mobile')}
                  className={`p-1.5 rounded-lg transition ${
                    previewDevice === 'mobile'
                      ? 'bg-sand text-burgundy'
                      : 'text-sand-200 hover:bg-white/10'
                  }`}
                  title="نمای موبایل"
                >
                  <Smartphone className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewNonce((n) => n + 1)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-sand-50 text-[11px] font-bold"
                  title="شروع مجدد پیش‌نمایش"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>شروع دوباره</span>
                </button>
              </div>
            </div>

            <div className="p-3 bg-sand-100 flex justify-center">
              <div
                className={`bg-white rounded-2xl overflow-hidden shadow-inner border border-sage/30 transition-all duration-300 ${
                  previewDevice === 'mobile'
                    ? 'w-[320px] sm:w-[360px] h-[560px] sm:h-[640px] max-w-full'
                    : 'w-full h-[560px] sm:h-[640px]'
                }`}
              >
                <iframe
                  key={`${config.themeId}-${config.mechanic}-${previewNonce}`}
                  title="Live Invitation Preview"
                  srcDoc={livePreviewHtml}
                  className="w-full h-full border-0"
                  sandbox="allow-scripts"
                />
              </div>
            </div>

            <div className="px-4 py-2.5 bg-sand-50 border-t border-sand-200 text-[11px] text-sage-700 text-center font-medium">
              روی دکمه‌های <strong>«بله»</strong> و <strong>«نه»</strong> کلیک کن و نتیجه را
              همین‌جا ببین.
            </div>
          </div>
        </div>
      </div>

      {/* Ready-made Preset Questions Modal */}
      {presetModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-sand-50 border border-sand-300 rounded-3xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="p-5 bg-burgundy text-sand-50 flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-base">سوال‌های آماده</h3>
                <p className="text-xs text-sand-200/85">
                  هر سوال را با یک کلیک اضافه کن؛ بعداً می‌توانی ویرایشش کنی.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPresetModalOpen(false)}
                className="px-3 py-1.5 rounded-xl bg-white/15 text-xs font-bold"
              >
                بستن ✕
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-3">
              {[...matchingPresets, ...otherPresets].map((preset) => (
                <div
                  key={preset.id}
                  className="p-4 rounded-2xl bg-white border border-sand-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-burgundy/50 transition"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">{preset.emoji}</span>
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-sand-200 text-burgundy font-bold">
                        {preset.category}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-sage-100 text-sage-700 font-semibold">
                        {preset.language === 'fa' ? 'فارسی' : 'English'}
                      </span>
                    </div>
                    <div className="text-sm font-extrabold text-burgundy-900">
                      {preset.title}
                    </div>
                    {preset.options.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {preset.options.map((o) => (
                          <span
                            key={o.id}
                            className="text-[11px] px-2 py-0.5 rounded-lg bg-sand-50 border border-sand-200 text-sage-700"
                          >
                            {o.emoji} {o.label}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => addFromPreset(preset.id)}
                    className="shrink-0 px-4 py-2.5 rounded-xl bg-burgundy hover:bg-burgundy-600 text-sand-50 text-xs font-bold"
                  >
                    + افزودن سوال
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
