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
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const senderFileRef = useRef<HTMLInputElement>(null);
  const partnerFileRef = useRef<HTMLInputElement>(null);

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
      noPhotoFallback: config.noPhotoFallback,
      themeId: config.themeId,
      mechanic: config.mechanic,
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
      showNotice('ok', 'تصویر با کیفیت بهینه آماده و در قالب جاسازی شد ✨');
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
      showNotice('ok', 'پروژه با موفقیت در پایگاه داده حساب شما ذخیره شد 💾');
    } catch (err: any) {
      showNotice('err', err?.message || 'خطا در ذخیره پروژه');
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadStandaloneHtml = async () => {
    setExporting(true);
    try {
      // Save or increment download count via backend SOLID exporter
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
      showNotice(
        'ok',
        `فایل مستقل ${exported.filename} با موفقیت ساخته و دانلود شد! 🎉`
      );
    } catch (err: any) {
      showNotice('err', err?.message || 'خطا در تولید فایل HTML');
    } finally {
      setExporting(false);
    }
  };

  const stepTabs: Array<{ id: BuilderStep; label: string; icon: React.ReactNode }> = [
    { id: 1, label: '۱. جنسیت، نام و عکس', icon: <User className="w-4 h-4" /> },
    { id: 2, label: `۲. انتخاب تم (${themes.length})`, icon: <Palette className="w-4 h-4" /> },
    { id: 3, label: '۳. حرکت دکمه «نه»', icon: <Wand2 className="w-4 h-4" /> },
    {
      id: 4,
      label: `۴. سوالات قرار (${config.questions.length})`,
      icon: <MessageSquareHeart className="w-4 h-4" />,
    },
  ];

  const matchingPresets = presets.filter((p) => p.language === config.language);
  const otherPresets = presets.filter((p) => p.language !== config.language);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6">
      {/* Top Action Bar */}
      <div className="bg-white rounded-3xl p-4 sm:p-5 shadow-sm border border-sand-300 mb-6 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <div className="flex-1 flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex-1 max-w-sm">
            <label className="block text-[11px] font-bold text-sage-600 mb-1">
              عنوان پروژه در داشبورد شما
            </label>
            <input
              type="text"
              value={projectTitle}
              onChange={(e) => onChangeTitle(e.target.value)}
              placeholder={`مثلاً: سورپرایز قرار برای ${config.partnerName || 'نسیم'}`}
              className="w-full px-3.5 py-2 rounded-xl bg-sand-50 border border-sage/40 focus:border-burgundy focus:bg-white text-sm font-bold text-burgundy-900 outline-none"
            />
          </div>
          {activeProjectId && (
            <span className="inline-flex self-start sm:self-end items-center gap-1 px-3 py-2 rounded-xl bg-sand-100 text-burgundy text-xs font-bold border border-sand-300">
              <Check className="w-3.5 h-3.5" />
              <span>در حال ویرایش پروژه #{activeProjectId}</span>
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
            <span>
              {exporting ? 'در حال ساخت فایل...' : 'تحویل خروجی فایل HTML اختصاصی'}
            </span>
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
                  <h2 className="text-lg font-black text-burgundy mb-1">
                    مشخصات شما، طرف مقابل و تصاویر (انتخابی)
                  </h2>
                  <p className="text-xs text-sage-600">
                    ابتدا جنسیت خودتان و نام‌ها را وارد کنید. آپلود عکس کاملاً دلخواه است!
                  </p>
                </div>

                {/* Gender & Output Language */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-sand-50 border border-sand-200">
                  <div>
                    <label className="block text-xs font-extrabold text-burgundy mb-2">
                      ۱. جنسیت شما چیست؟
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
                      زبان فایل خروجی HTML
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
                        فارسی (راست‌چین)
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
                        English (چپ‌چین)
                      </button>
                    </div>
                  </div>
                </div>

                {/* Names */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-extrabold text-burgundy mb-1.5">
                      ۲. نام شما (دعوت‌کننده)
                    </label>
                    <input
                      type="text"
                      value={config.senderName}
                      onChange={(e) => updateField('senderName', e.target.value)}
                      placeholder={config.language === 'fa' ? 'مثلاً: عرفان' : 'e.g. Erfan'}
                      className="w-full px-4 py-3 rounded-xl bg-sand-50 border border-sage/40 focus:border-burgundy focus:bg-white text-sm font-bold outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold text-burgundy mb-1.5">
                      ۳. نام طرف مقابل (مخاطب خاص)
                    </label>
                    <input
                      type="text"
                      value={config.partnerName}
                      onChange={(e) => updateField('partnerName', e.target.value)}
                      placeholder={config.language === 'fa' ? 'مثلاً: نسیم' : 'e.g. Nasim'}
                      className="w-full px-4 py-3 rounded-xl bg-sand-50 border border-sage/40 focus:border-burgundy focus:bg-white text-sm font-bold outline-none"
                    />
                  </div>
                </div>

                {/* Optional Photos */}
                <div className="p-4 sm:p-5 rounded-2xl bg-sand-50 border border-sand-300">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div>
                      <h3 className="text-sm font-extrabold text-burgundy">
                        ۴. آپلود عکس‌ها (کاملاً اختیاری و انتخابی)
                      </h3>
                      <p className="text-xs text-sage-600">
                        می‌توانید عکس هر دو نفر، فقط یک نفر، یا هیچ‌کدام را قرار ندهید!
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
                        <option value="monogram">حالت بدون عکس: آواتار حرف اول اسم</option>
                        <option value="minimal-heart">حالت بدون عکس: فقط قلب تپنده مینیمال</option>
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
                          جاسازی آفلاین در HTML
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
                          جاسازی آفلاین در HTML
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

                {/* Optional Text Customization Accordion */}
                <div className="rounded-2xl border border-sage/35 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setCopyAccordionOpen(!copyAccordionOpen)}
                    className="w-full px-4 py-3.5 bg-sand-100/70 flex items-center justify-between text-xs font-extrabold text-burgundy"
                  >
                    <span>ویرایش متن دعوت‌نامه، تگ‌ها و پیام تبریک (اختیاری - پیش‌فرض آماده است)</span>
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
                    مرحله بعد: انتخاب تم خروجی ←
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: 11 THEMES GALLERY */}
            {step === 2 && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-lg font-black text-burgundy mb-1">
                    انتخاب تم ظاهری خروجی ({themes.length} تم اختصاصی)
                  </h2>
                  <p className="text-xs text-sage-600">
                    تم اول همان تم کلاسیک اصلی شما (نسیم) است + ۱۰ تم کاملاً متفاوت جدید. فقط تم
                    انتخابی شما وارد فایل HTML خروجی می‌شود!
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {themes.map((t) => {
                    const selected = config.themeId === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => updateField('themeId', t.id)}
                        className={`text-right p-4 rounded-2xl border-2 transition relative flex flex-col justify-between gap-3 ${
                          selected
                            ? 'border-burgundy bg-sand-100/80 shadow-md'
                            : 'border-sand-200 bg-sand-50/40 hover:border-sage'
                        }`}
                      >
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
                            {t.isDark ? 'تم تیره شاعرانه' : 'تم روشن لطیف'}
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
                    → مرحله قبل
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="px-6 py-3 rounded-xl bg-burgundy text-sand-50 text-sm font-bold shadow"
                  >
                    مرحله بعد: رفتار دکمه «نه» ←
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: PLAYFUL "NO" BUTTON MECHANICS */}
            {step === 3 && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-lg font-black text-burgundy mb-1">
                    مکانیک تعاملی و خلاقانه دکمه «نه»
                  </h2>
                  <p className="text-xs text-sage-600">
                    هر حالت را انتخاب کنید و همین لحظه در پیش‌نمایش سمت چپ با موس امتحانش کنید!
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
                    → مرحله قبل
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(4)}
                    className="px-6 py-3 rounded-xl bg-burgundy text-sand-50 text-sm font-bold shadow"
                  >
                    مرحله بعد: سوالات بعد از «بله» ←
                  </button>
                </div>
              </div>
            )}

            {/* STEP 4: POST-YES INTERACTIVE QUESTIONS & VENUE BUILDER */}
            {step === 4 && (
              <div className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-black text-burgundy mb-1">
                      صفحات بعد از کلیک روی «بله» ({config.questions.length} سوال فعال)
                    </h2>
                    <p className="text-xs text-sage-600">
                      مکان قرار، زمان، خوراکی یا ۴ تا ۵ سوال دلخواه بپرسید! در پایان همه انتخاب‌ها
                      روی بلیت رسمی قرار ثبت می‌شوند.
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
                    <span>+ انتخاب از سوالات آماده (مکان قرار و...)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => addCustomQuestion('single')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white text-burgundy border border-burgundy/25 text-xs font-bold hover:bg-sand-50 transition"
                  >
                    <Plus className="w-4 h-4" />
                    <span>سوال چهارگزینه‌ای دلخواه</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => addCustomQuestion('text')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white text-burgundy-900 border border-sage/40 text-xs font-bold hover:bg-sand-50 transition"
                  >
                    <Plus className="w-4 h-4" />
                    <span>سوال با پاسخ متنی آزاد</span>
                  </button>
                </div>

                {/* Questions List */}
                {config.questions.length === 0 ? (
                  <div className="p-8 text-center rounded-2xl bg-sand-50 border border-dashed border-sage/50">
                    <Sparkles className="w-8 h-8 text-burgundy mx-auto mb-2 opacity-75" />
                    <div className="text-sm font-bold text-burgundy mb-1">
                      هنوز سوالی برای بعد از دکمه «بله» اضافه نشده است
                    </div>
                    <p className="text-xs text-sage-600">
                      اگر بدون سوال بماند، بلافاصله بعد از کلیک روی «بله» صفحه جشن و بلیت قرار باز
                      می‌شود. برای افزودن انتخاب مکان قرار یا سوالات بیشتر از دکمه‌های بالا استفاده
                      کنید.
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
                            صفحه سوال {qIdx + 1} پس از «بله»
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
                    → مرحله قبل
                  </button>

                  <button
                    type="button"
                    disabled={exporting}
                    onClick={handleDownloadStandaloneHtml}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-burgundy text-sand-50 text-sm font-extrabold shadow-lg"
                  >
                    <Download className="w-4 h-4" />
                    <span>دانلود فایل HTML نهایی</span>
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
                <span className="text-xs font-extrabold">
                  پیش‌نمایش زنده و کاملاً تعاملی خروجی HTML
                </span>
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
                  <span>ریست</span>
                </button>
              </div>
            </div>

            <div className="p-3 bg-sand-100 flex justify-center">
              <div
                className={`bg-white rounded-2xl overflow-hidden shadow-inner border border-sage/30 transition-all duration-300 ${
                  previewDevice === 'mobile' ? 'w-[360px] h-[640px]' : 'w-full h-[640px]'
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
              💡 موس را داخل کادر بالا روی دکمه <strong>«نه»</strong> و <strong>«بله»</strong> ببرید
              و تمام مراحل و سوالات را زنده تست کنید!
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
                <h3 className="font-extrabold text-base">بانک سوالات آماده دعوت‌نامه</h3>
                <p className="text-xs text-sand-200/85">
                  هر سوال را با یک کلیک به دعوت‌نامه خود اضافه کنید و در صورت تمایل ویرایشش کنید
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
