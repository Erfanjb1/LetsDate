import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  InvitationConfig,
  InvitationProjectDTO,
  PhotoLayoutConfig,
  PhotoLayoutItem,
  PostYesQuestion,
  QuestionType,
} from '../../shared/types/domain';
import {
  createDefaultInvitationConfig,
  presetToPostYesQuestion,
} from '../../shared/presets/defaultPresets';
import { BUTTON_MECHANICS } from '../../shared/generator/mechanicStrategies';
import { generateStandaloneInvitationHtml } from '../../shared/generator/standaloneHtmlBuilder';
import { HEADLINE_PRESETS } from '../../shared/presets/headlinePresets';
import { MUSIC_MOODS, MUSIC_PRESETS } from '../../shared/music/musicLibrary';
import { VISUAL_EFFECTS } from '../../shared/presets/visualEffects';
import {
  PHOTO_LAYOUT_PRESETS,
  buildLayoutItems,
  getAlbumPhotoIds,
  getConfigPhotos,
  getTopPhotoIds,
  isAllowedPhotoPreset,
  syncPhotoLayout,
} from '../../shared/presets/photoLayoutPresets';
import { PhotoLayoutEditor } from './PhotoLayoutEditor';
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
  const [layoutEditorOpen, setLayoutEditorOpen] = useState(false);
  const [musicTab, setMusicTab] = useState<'library' | 'custom'>('library');
  const [musicMood, setMusicMood] = useState('all');
  const [flashSection, setFlashSection] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const senderFileRef = useRef<HTMLInputElement>(null);
  const partnerFileRef = useRef<HTMLInputElement>(null);
  const galleryFileRef = useRef<HTMLInputElement>(null);
  const musicFileRef = useRef<HTMLInputElement>(null);
  const previewIframeRef = useRef<HTMLIFrameElement>(null);
  const headlineSectionRef = useRef<HTMLDivElement>(null);
  const photosSectionRef = useRef<HTMLDivElement>(null);
  const musicSectionRef = useRef<HTMLDivElement>(null);
  const perksSectionRef = useRef<HTMLDivElement>(null);
  const textMoreRef = useRef<HTMLDivElement>(null);

  const livePreviewHtml = useMemo(() => {
    return generateStandaloneInvitationHtml(config, themes, { editorMode: true });
  }, [config, themes, previewNonce]);

  useEffect(() => {
    const onPreviewMessage = (event: MessageEvent) => {
      const data = event.data;
      if (!data || data.source !== 'letsdate-preview' || data.type !== 'edit-section') return;
      const section = String(data.section || '');
      const targets: Record<
        string,
        { key: string; ref: React.RefObject<HTMLDivElement | null> }
      > = {
        badge: { key: 'headline', ref: headlineSectionRef },
        headline: { key: 'headline', ref: headlineSectionRef },
        description: { key: 'textMore', ref: textMoreRef },
        buttons: { key: 'textMore', ref: textMoreRef },
        perks: { key: 'perks', ref: perksSectionRef },
        photos: { key: 'photos', ref: photosSectionRef },
        album: { key: 'photos', ref: photosSectionRef },
        music: { key: 'music', ref: musicSectionRef },
      };
      const target = targets[section];
      if (!target) return;
      if (section === 'description' || section === 'buttons') {
        setCopyAccordionOpen(true);
      }
      setStep(1);
      setFlashSection(target.key);
      window.setTimeout(() => {
        target.ref.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 140);
      window.setTimeout(() => setFlashSection(null), 2400);
    };
    window.addEventListener('message', onPreviewMessage);
    return () => window.removeEventListener('message', onPreviewMessage);
  }, []);

  const flashCls = (key: string) =>
    flashSection === key ? 'ring-2 ring-burgundy/45 ring-offset-2 ring-offset-sand-50' : '';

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

  const remapGalleryId = (id: string, removedIndex: number): string | null => {
    if (id === `gallery-${removedIndex}`) return null;
    const match = /^gallery-(\d+)$/.exec(id);
    if (!match) return id;
    const idx = Number(match[1]);
    return idx > removedIndex ? `gallery-${idx - 1}` : id;
  };

  const applyPhotoStructure = (
    next: InvitationConfig,
    overrides: { topIds?: string[]; albumIds?: string[]; layout?: PhotoLayoutConfig | null } = {}
  ): InvitationConfig => {
    const allIds = getConfigPhotos(next).map((p) => p.id);
    const resolvedTop =
      overrides.topIds !== undefined
        ? overrides.topIds
        : next.topPhotoIds !== undefined
        ? next.topPhotoIds
        : getTopPhotoIds(config);
    const resolvedAlbum =
      overrides.albumIds !== undefined
        ? overrides.albumIds
        : next.albumPhotoIds !== undefined
        ? next.albumPhotoIds
        : getAlbumPhotoIds(config);
    const topIds = resolvedTop.filter((id) => allIds.includes(id));
    const albumIds = resolvedAlbum.filter((id) => allIds.includes(id));
    let layout = overrides.layout !== undefined ? overrides.layout : next.photoLayout;
    if (layout) {
      if (topIds.length === 0) {
        layout = null;
      } else {
        const preset = isAllowedPhotoPreset(layout.preset) ? layout.preset : 'classic';
        const defaults = buildLayoutItems(preset, topIds);
        const items: Record<string, PhotoLayoutItem> = {};
        for (const id of topIds) {
          items[id] = layout.items?.[id] || defaults[id];
        }
        layout = { preset, items };
      }
    }
    return { ...next, topPhotoIds: topIds, albumPhotoIds: albumIds, photoLayout: layout };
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
      const prevTop = getTopPhotoIds(config);
      const prevAlbum = getAlbumPhotoIds(config);
      const newIds = prepared.map((_, i) => `gallery-${current.length + i}`);
      const next = applyPhotoStructure(
        { ...config, galleryPhotos: [...current, ...prepared] },
        { topIds: prevTop, albumIds: [...prevAlbum, ...newIds] }
      );
      onChangeConfig(next);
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
    const nextGallery = (config.galleryPhotos || []).filter((_, i) => i !== index);
    const nextTop = getTopPhotoIds(config)
      .map((id) => remapGalleryId(id, index))
      .filter((id): id is string => Boolean(id));
    const nextAlbum = getAlbumPhotoIds(config)
      .map((id) => remapGalleryId(id, index))
      .filter((id): id is string => Boolean(id));
    let nextLayout = config.photoLayout;
    if (nextLayout) {
      const items: Record<string, PhotoLayoutItem> = {};
      Object.entries(nextLayout.items || {}).forEach(([id, item]) => {
        const mapped = remapGalleryId(id, index);
        if (mapped) items[mapped] = item;
      });
      nextLayout = { preset: nextLayout.preset, items };
    }
    onChangeConfig(
      applyPhotoStructure(
        { ...config, galleryPhotos: nextGallery },
        { topIds: nextTop, albumIds: nextAlbum, layout: nextLayout }
      )
    );
  };

  const handleLayoutChange = (layout: PhotoLayoutConfig) => {
    onChangeConfig(applyPhotoStructure({ ...config, photoLayout: layout }, { layout }));
  };

  const handleTogglePlacement = (
    photoId: string,
    area: 'top' | 'album',
    enabled: boolean
  ) => {
    const currentTop = getTopPhotoIds(config);
    const currentAlbum = getAlbumPhotoIds(config);
    const nextTop =
      area === 'top'
        ? enabled
          ? Array.from(new Set([...currentTop, photoId]))
          : currentTop.filter((id) => id !== photoId)
        : currentTop;
    const nextAlbum =
      area === 'album'
        ? enabled
          ? Array.from(new Set([...currentAlbum, photoId]))
          : currentAlbum.filter((id) => id !== photoId)
        : currentAlbum;
    onChangeConfig(applyPhotoStructure(config, { topIds: nextTop, albumIds: nextAlbum }));
  };

  const openLayoutEditor = () => {
    const photos = getConfigPhotos(config);
    if (photos.length === 0) {
      showNotice('err', 'برای چیدن عکس‌ها اول حداقل یک عکس اضافه کن.');
      return;
    }
    const topIds = getTopPhotoIds(config);
    const albumIds = getAlbumPhotoIds(config);
    if (!config.photoLayout && topIds.length > 0) {
      const layout = syncPhotoLayout(null, topIds, 'classic');
      onChangeConfig(
        applyPhotoStructure({ ...config, photoLayout: layout }, { topIds, albumIds, layout })
      );
    } else {
      onChangeConfig(applyPhotoStructure(config, { topIds, albumIds }));
    }
    setLayoutEditorOpen(true);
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
        musicPreset: null,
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
      musicPreset: trimmed ? null : config.musicPreset,
    });
  };

  const selectMusicPreset = (presetId: string) => {
    const same = config.musicPreset === presetId;
    onChangeConfig({
      ...config,
      musicPreset: same ? null : presetId,
      musicBase64: null,
      musicUrl: '',
      musicName: null,
    });
    showNotice('ok', same ? 'موسیقی حذف شد.' : 'موسیقی انتخابی اضافه شد؛ در پیش‌نمایش پخش می‌شود.');
  };

  const removeMusic = () => {
    onChangeConfig({
      ...config,
      musicUrl: '',
      musicBase64: null,
      musicName: null,
      musicPreset: null,
    });
  };

  const handlePhotoUpload = async (
    target: 'senderPhotoBase64' | 'partnerPhotoBase64',
    file?: File
  ) => {
    if (!file) return;
    try {
      const base64 = await compressImageFileToBase64(file, 640);
      const photoId = target === 'senderPhotoBase64' ? 'sender' : 'partner';
      const nextTop = Array.from(new Set([...getTopPhotoIds(config), photoId]));
      const nextAlbum = getAlbumPhotoIds(config);
      onChangeConfig(
        applyPhotoStructure(
          { ...config, [target]: base64 },
          { topIds: nextTop, albumIds: nextAlbum }
        )
      );
      showNotice('ok', 'عکس انتخاب و آماده شد.');
    } catch (err: any) {
      showNotice('err', err?.message || 'خطا در پردازش عکس');
    }
  };

  const handleRemovePhoto = (target: 'senderPhotoBase64' | 'partnerPhotoBase64') => {
    const photoId = target === 'senderPhotoBase64' ? 'sender' : 'partner';
    const nextTop = getTopPhotoIds(config).filter((id) => id !== photoId);
    const nextAlbum = getAlbumPhotoIds(config).filter((id) => id !== photoId);
    onChangeConfig(
      applyPhotoStructure(
        { ...config, [target]: null },
        { topIds: nextTop, albumIds: nextAlbum }
      )
    );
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
    { id: 1, label: '۱. متن و عکس', icon: <User className="w-4 h-4" /> },
    { id: 2, label: '۲. تم و افکت', icon: <Palette className="w-4 h-4" /> },
    { id: 3, label: '۳. دکمه «نه»', icon: <Wand2 className="w-4 h-4" /> },
    {
      id: 4,
      label: `۴. سوال‌ها (${config.questions.length})`,
      icon: <MessageSquareHeart className="w-4 h-4" />,
    },
  ];

  const matchingPresets = presets.filter((p) => p.language === 'fa');
  const filteredThemes = themes.filter(
    (t) => themeFilter === 'all' || THEME_CATEGORY[t.id] === themeFilter
  );
  const filteredMusic = MUSIC_PRESETS.filter(
    (p) => musicMood === 'all' || p.mood === musicMood
  );
  const currentTheme = themes.find((t) => t.id === config.themeId) || themes[0];
  const layoutPreset = PHOTO_LAYOUT_PRESETS.find((p) => p.id === config.photoLayout?.preset);
  const hasAnyPhoto = Boolean(
    config.senderPhotoBase64 || config.partnerPhotoBase64 || (config.galleryPhotos || []).length
  );
  const topPhotoCount = getTopPhotoIds(config).length;
  const albumPhotoCount = getAlbumPhotoIds(config).length;
  const selectedMusic =
    MUSIC_PRESETS.find((p) => p.id === config.musicPreset) || null;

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
            {/* STEP 1: TEXT, NAMES & PHOTOS */}
            {step === 1 && (
              <div className="space-y-5">
                <div>
                  <div className="text-[11px] font-bold text-burgundy/70 mb-1">مرحله ۱ از ۴</div>
                  <h2 className="text-lg font-black text-burgundy mb-1">متن، نام‌ها و عکس‌ها</h2>
                  <p className="text-xs text-sage-600 leading-relaxed">
                    متن دعوت‌نامه را انتخاب یا خودت بنویس، نام‌ها را وارد کن و اگر دوست داشتی عکس
                    اضافه کن.
                  </p>
                </div>

                {/* Names */}
                <div className="p-4 rounded-2xl bg-sand-50 border border-sand-200">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-extrabold text-burgundy mb-1.5">
                        نام شما (دعوت‌کننده)
                      </label>
                      <input
                        type="text"
                        value={config.senderName}
                        onChange={(e) => updateField('senderName', e.target.value)}
                        placeholder="مثلاً: امین"
                        className="w-full px-4 py-3 rounded-xl bg-white border border-sage/40 focus:border-burgundy text-sm font-bold outline-none"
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
                        placeholder="مثلاً: سارا"
                        className="w-full px-4 py-3 rounded-xl bg-white border border-sage/40 focus:border-burgundy text-sm font-bold outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Top text */}
                <div
                  ref={headlineSectionRef}
                  className={`p-4 sm:p-5 rounded-2xl bg-sand-50 border border-sand-200 space-y-4 transition-all ${flashCls(
                    'headline'
                  )}`}
                >
                  <div>
                    <h3 className="text-sm font-extrabold text-burgundy">متن بالای دعوت‌نامه</h3>
                    <p className="text-[11px] text-sage-600 mt-1 leading-relaxed">
                      یکی از متن‌های آماده را انتخاب کن یا متن دلخواه خودت را بنویس. برای درج نام
                      طرف مقابل از{' '}
                      <span dir="ltr" className="font-mono font-bold">
                        {'{partner}'}
                      </span>{' '}
                      استفاده کن.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {HEADLINE_PRESETS.map((preset) => {
                      const selected = config.headline === preset.template;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => updateField('headline', preset.template)}
                          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-[11px] font-bold transition ${
                            selected
                              ? 'bg-burgundy text-sand-50 border-burgundy shadow-sm'
                              : 'bg-white text-burgundy-900 border-sand-300 hover:bg-sand-100'
                          }`}
                        >
                          <span>{preset.emoji}</span>
                          <span>{preset.label}</span>
                        </button>
                      );
                    })}
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-burgundy-800 mb-1.5">
                      متن دلخواه تو
                    </label>
                    <textarea
                      rows={2}
                      value={config.headline}
                      onChange={(e) => updateField('headline', e.target.value)}
                      placeholder="مثلاً: {partner} جان، با من قرار می‌ذاری؟"
                      className="w-full px-3.5 py-3 rounded-xl bg-white border border-sage/40 focus:border-burgundy outline-none text-sm font-bold text-burgundy-900 leading-relaxed resize-y"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-burgundy-800 mb-1.5">
                        برچسب کوچک بالای کارت
                      </label>
                      <input
                        type="text"
                        value={config.badgeText}
                        onChange={(e) => updateField('badgeText', e.target.value)}
                        placeholder="مثلاً: یک سوال خیلی خاص"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-sage/40 focus:border-burgundy outline-none text-xs font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-burgundy-800 mb-1.5">
                        چینش متن‌ها
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {(
                          [
                            { id: 'center', label: 'وسط' },
                            { id: 'right', label: 'راست' },
                            { id: 'left', label: 'چپ' },
                          ] as const
                        ).map((align) => (
                          <button
                            key={align.id}
                            type="button"
                            onClick={() => updateField('textAlign', align.id)}
                            className={`py-2 rounded-xl text-[11px] font-bold border transition ${
                              (config.textAlign || 'center') === align.id
                                ? 'bg-burgundy text-sand-50 border-burgundy'
                                : 'bg-white text-burgundy-900 border-sand-300'
                            }`}
                          >
                            {align.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Perks / short chips */}
                <div
                  ref={perksSectionRef}
                  className={`p-4 sm:p-5 rounded-2xl bg-sand-50 border border-sand-200 space-y-3 transition-all ${flashCls(
                    'perks'
                  )}`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-extrabold text-burgundy">
                        جمله‌های کوتاه (مزیت‌ها)
                      </h3>
                      <p className="text-[11px] text-sage-600 mt-1 leading-relaxed">
                        این جمله‌ها به شکل چیپ‌های قشنگ زیر متن اصلی نشون داده می‌شن؛ هر تعدادی
                        خواستی اضافه یا حذف کن یا کل بخش رو خاموش کن.
                      </p>
                    </div>
                    <div className="inline-flex items-center gap-2 shrink-0">
                      <span className="text-[11px] font-bold text-burgundy-800">نمایش این بخش</span>
                      <button
                        type="button"
                        onClick={() => updateField('showPerks', config.showPerks === false)}
                        aria-pressed={config.showPerks !== false}
                        className={`relative w-11 h-6 rounded-full transition ${
                          config.showPerks !== false ? 'bg-burgundy' : 'bg-sage-300'
                        }`}
                        title="نمایش یا حذف بخش مزیت‌ها"
                      >
                        <span
                          className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${
                            config.showPerks !== false ? 'right-0.5' : 'right-[22px]'
                          }`}
                        />
                      </button>
                    </div>
                  </div>

                  {config.showPerks !== false && (
                    <div className="space-y-2">
                      {(config.perks || []).map((perk, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <span className="w-8 h-9 rounded-xl bg-gradient-to-bl from-rose-50 to-amber-50 border border-rose-100 flex items-center justify-center text-xs font-black text-[#b33456] shrink-0">
                            {idx + 1}
                          </span>
                          <input
                            type="text"
                            value={perk}
                            onChange={(e) => {
                              const next = [...(config.perks || [])];
                              next[idx] = e.target.value;
                              updateField('perks', next);
                            }}
                            placeholder="مثلاً: ✨ یه شب به‌یادماندنی"
                            className="flex-1 px-3.5 py-2.5 rounded-xl bg-white border border-sage/40 focus:border-burgundy outline-none text-xs font-semibold"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateField(
                                'perks',
                                (config.perks || []).filter((_, i) => i !== idx)
                              )
                            }
                            className="p-2 rounded-xl bg-white border border-red-100 text-red-500 hover:bg-red-50 transition shrink-0"
                            title="حذف جمله"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}

                      {(config.perks || []).length === 0 && (
                        <p className="text-[11px] text-sage-600 text-center py-1">
                          جمله‌ای وجود نداره؛ از دکمه پایین اضافه کن یا بخش رو خاموش بذار.
                        </p>
                      )}

                      {(config.perks || []).length < 8 && (
                        <button
                          type="button"
                          onClick={() =>
                            updateField('perks', [
                              ...(config.perks || []),
                              '✨ یه لحظه قشنگ دیگه',
                            ])
                          }
                          className="w-full py-2.5 rounded-xl border border-dashed border-rose-200 text-[11px] font-bold text-[#8a1730] hover:bg-rose-50 transition inline-flex items-center justify-center gap-1.5"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>افزودن جمله جدید</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Optional Photos */}
                <div
                  ref={photosSectionRef}
                  className={`p-4 sm:p-5 rounded-2xl bg-sand-50 border border-sand-300 transition-all ${flashCls(
                    'photos'
                  )}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div>
                      <h3 className="text-sm font-extrabold text-burgundy">عکس‌ها (اختیاری)</h3>
                      <p className="text-xs text-sage-600">
                        عکس هر دو نفر، فقط یکی، یا هیچ‌کدام؛ بعد می‌توانی چیدمان و زاویه‌شان را
                        دلخواه تغییر بدهی.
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
                              onClick={() => handleRemovePhoto('senderPhotoBase64')}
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
                              onClick={() => handleRemovePhoto('partnerPhotoBase64')}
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

                  {hasAnyPhoto && (
                    <div className="mt-4 p-4 rounded-3xl bg-gradient-to-bl from-[#fff5f7] via-white to-[#fdf9f0] border border-rose-100 flex flex-wrap items-center justify-between gap-3 shadow-sm">
                      <div className="flex items-center gap-3">
                        <span className="w-11 h-11 rounded-2xl bg-white shadow-sm flex items-center justify-center text-xl shrink-0">
                          {layoutPreset?.emoji || '🖼️'}
                        </span>
                        <div>
                          <div className="text-xs font-extrabold text-burgundy-900">
                            چیدمان عکس‌ها
                            {layoutPreset ? ` • ${layoutPreset.titleFa}` : ' • پیش‌فرض'}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#fde8ee] text-[#8a1730] font-bold">
                              {topPhotoCount} عکس بالای کارت
                            </span>
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold">
                              {albumPhotoCount} عکس در آلبوم پایین
                            </span>
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={openLayoutEditor}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl text-sand-50 text-xs font-bold transition shrink-0 shadow-md hover:brightness-110"
                        style={{ background: 'linear-gradient(135deg, #8a1730, #c23d63)' }}
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>تنظیم چیدمان و جای عکس‌ها</span>
                      </button>
                    </div>
                  )}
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
                <div
                  ref={musicSectionRef}
                  className={`p-4 sm:p-5 rounded-2xl bg-sand-50 border border-sand-300 space-y-4 transition-all ${flashCls(
                    'music'
                  )}`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-extrabold text-burgundy flex items-center gap-1.5">
                        <Music className="w-4 h-4" />
                        <span>موسیقی پس‌زمینه (اختیاری)</span>
                      </h3>
                      <p className="text-xs text-sage-600 mt-1 leading-relaxed">
                        از کتابخانه آماده انتخاب کن یا آهنگ خودت را آپلود/لینک کن؛ با اولین لمس
                        مخاطب پخش می‌شود.
                      </p>
                    </div>
                    {(config.musicPreset || config.musicBase64 || config.musicUrl) && (
                      <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
                        موسیقی انتخاب شده
                      </span>
                    )}
                  </div>

                  <div className="flex p-1 rounded-2xl bg-sand-200/70 border border-sage/30 max-w-sm">
                    <button
                      type="button"
                      onClick={() => setMusicTab('library')}
                      className={`flex-1 py-2 rounded-xl text-xs font-bold transition ${
                        musicTab === 'library'
                          ? 'bg-burgundy text-sand-50 shadow-sm'
                          : 'text-burgundy-800 hover:bg-sand/50'
                      }`}
                    >
                      کتابخانه آماده
                    </button>
                    <button
                      type="button"
                      onClick={() => setMusicTab('custom')}
                      className={`flex-1 py-2 rounded-xl text-xs font-bold transition ${
                        musicTab === 'custom'
                          ? 'bg-burgundy text-sand-50 shadow-sm'
                          : 'text-burgundy-800 hover:bg-sand/50'
                      }`}
                    >
                      آهنگ خودم
                    </button>
                  </div>

                  {musicTab === 'library' ? (
                    <div className="space-y-3">
                      <div className="flex flex-wrap gap-1.5">
                        {MUSIC_MOODS.map((mood) => (
                          <button
                            key={mood.id}
                            type="button"
                            onClick={() => setMusicMood(mood.id)}
                            className={`px-3 py-1.5 rounded-full text-[11px] font-bold border transition ${
                              musicMood === mood.id
                                ? 'bg-burgundy text-sand-50 border-burgundy'
                                : 'bg-white text-burgundy-900 border-sand-300 hover:bg-sand-100'
                            }`}
                          >
                            {mood.label}
                          </button>
                        ))}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {filteredMusic.map((preset) => {
                          const selected = config.musicPreset === preset.id;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() => selectMusicPreset(preset.id)}
                              className={`text-right p-3 rounded-2xl border-2 transition flex items-center gap-3 ${
                                selected
                                  ? 'border-burgundy bg-white shadow-sm'
                                  : 'border-sand-200 bg-white/70 hover:border-sage'
                              }`}
                            >
                              <span className="w-10 h-10 rounded-xl bg-sand-100 flex items-center justify-center text-xl shrink-0">
                                {preset.emoji}
                              </span>
                              <span className="flex-1 min-w-0">
                                <span className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-extrabold text-burgundy-900">
                                    {preset.titleFa}
                                  </span>
                                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-sand-100 text-sage-700 font-bold shrink-0">
                                    {preset.moodFa}
                                  </span>
                                </span>
                                <span className="block text-[10px] text-sage-600 mt-0.5 leading-relaxed">
                                  {preset.descriptionFa}
                                </span>
                              </span>
                              {selected && <Check className="w-4 h-4 text-burgundy shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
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
                      <p className="text-[10px] text-sage-600">
                        فایل کوتاه تا ۳ مگابایت یا لینک مستقیم MP3.
                      </p>
                    </div>
                  )}

                  {selectedMusic && (
                    <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-white border border-sand-200 text-xs font-bold text-burgundy">
                      <span className="truncate">
                        🎵 {selectedMusic.titleFa} ({selectedMusic.moodFa})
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
                  )}
                </div>

                {/* Optional Text Customization Accordion */}
                <div
                  ref={textMoreRef}
                  className={`rounded-2xl border border-sage/35 overflow-hidden transition-all ${flashCls(
                    'textMore'
                  )}`}
                >
                  <button
                    type="button"
                    onClick={() => setCopyAccordionOpen(!copyAccordionOpen)}
                    className="w-full px-4 py-3.5 bg-sand-100/70 flex items-center justify-between text-xs font-extrabold text-burgundy"
                  >
                    <span>متن‌های بیشتر (اختیاری) — توضیح، دکمه‌ها و پیام پایانی</span>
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

                {/* Visual effect selector */}
                <div className="p-4 rounded-2xl bg-sand-50 border border-sand-200">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                    <div>
                      <h3 className="text-xs font-extrabold text-burgundy">افکت پس‌زمینه</h3>
                      <p className="text-[11px] text-sage-600">
                        افکت متحرک صفحه دعوت‌نامه را انتخاب کن.
                      </p>
                    </div>
                    <span className="text-[11px] font-bold text-sage-600">
                      {VISUAL_EFFECTS.find((e) => e.id === (config.visualEffect || 'auto'))?.labelFa}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {VISUAL_EFFECTS.map((effect) => {
                      const selected = (config.visualEffect || 'auto') === effect.id;
                      return (
                        <button
                          key={effect.id}
                          type="button"
                          onClick={() => updateField('visualEffect', effect.id)}
                          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-[11px] font-bold transition ${
                            selected
                              ? 'bg-burgundy text-sand-50 border-burgundy shadow-sm'
                              : 'bg-white text-burgundy-900 border-sand-300 hover:bg-sand-100'
                          }`}
                        >
                          <span>{effect.emoji}</span>
                          <span>{effect.labelFa}</span>
                        </button>
                      );
                    })}
                  </div>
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

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                        className={`w-full text-right p-3.5 rounded-2xl border-2 transition flex items-start gap-3 ${
                          selected
                            ? 'border-burgundy bg-sand-100/85 shadow-md'
                            : 'border-sand-200 bg-sand-50/50 hover:border-sage'
                        }`}
                      >
                        <div className="w-10 h-10 rounded-xl bg-white border border-sand-300 flex items-center justify-center text-xl shrink-0 shadow-sm">
                          {m.emoji}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1">
                            <span className="font-extrabold text-xs text-burgundy-900">
                              {m.titleFa}
                            </span>
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-burgundy/10 text-burgundy font-bold">
                              {m.badgeFa}
                            </span>
                          </div>
                          <p className="text-[11px] text-sage-700 leading-relaxed">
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
                  ref={previewIframeRef}
                  key={`${config.themeId}-${config.mechanic}-${previewNonce}`}
                  title="Live Invitation Preview"
                  srcDoc={livePreviewHtml}
                  className="w-full h-full border-0"
                  sandbox="allow-scripts"
                />
              </div>
            </div>

            <div className="px-4 py-2.5 bg-sand-50 border-t border-sand-200 text-[11px] text-sage-700 text-center font-medium leading-relaxed">
              روی دکمه‌های <strong>«بله»</strong> و <strong>«نه»</strong> کلیک کن و نتیجه را ببین؛
              روی متن‌ها و بخش‌های صفحه هم برو تا با علامت ✏️ سریع ویرایششون کنی.
            </div>
          </div>
        </div>
      </div>

      {layoutEditorOpen && currentTheme && (
        <PhotoLayoutEditor
          open={layoutEditorOpen}
          onClose={() => setLayoutEditorOpen(false)}
          config={config}
          theme={currentTheme}
          onChangeLayout={handleLayoutChange}
          onTogglePlacement={handleTogglePlacement}
        />
      )}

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
              {matchingPresets.map((preset) => (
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
