import React, { useEffect, useState } from 'react';
import {
  Download,
  Edit3,
  Trash2,
  Plus,
  FolderHeart,
  Sparkles,
  Share2,
  BarChart3,
  Eye,
  Heart,
  Copy,
  Check,
  X,
  CalendarDays,
  MapPin,
  RefreshCw,
  ExternalLink,
  Clock,
  QrCode,
  MessageSquareHeart,
} from 'lucide-react';
import type {
  InvitationProjectDTO,
  InvitationProjectStatsDTO,
} from '../../shared/types/domain';
import { getThemeById } from '../../shared/themes/themeRegistry';
import { BUTTON_MECHANICS } from '../../shared/generator/mechanicStrategies';
import { apiClient, triggerHtmlDownload } from '../api/client';
import { useAuth } from '../context/AuthContext';

interface MyProjectsViewProps {
  onOpenProject: (project: InvitationProjectDTO) => void;
  onCreateNew: () => void;
}

function toLocalDateTimeInput(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function fromLocalDateTimeInput(value: string): string | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function parseSqliteUtc(value: string): Date {
  const iso = value.includes('T') ? value : value.replace(' ', 'T') + 'Z';
  return new Date(iso);
}

function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  try {
    return new Intl.DateTimeFormat('fa-IR', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(d);
  } catch {
    return d.toLocaleString();
  }
}

function formatResponseTime(sqliteTime: string): string {
  const d = parseSqliteUtc(sqliteTime);
  if (Number.isNaN(d.getTime())) return sqliteTime;
  return formatDateTime(d.toISOString());
}

function downloadIcsFile(
  project: InvitationProjectDTO,
  dateAtIso: string
): void {
  const start = new Date(dateAtIso);
  if (Number.isNaN(start.getTime())) return;
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const escapeIcs = (text: string) =>
    text.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//LetsDate//Invitation//FA',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:letsdate-${project.id}-${start.getTime()}@letsdate.app`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(start)}`,
    `DTEND:${fmt(end)}`,
    `SUMMARY:${escapeIcs(`قرار با ${project.partnerName}`)}`,
    `DESCRIPTION:${escapeIcs(`دعوت‌نامه LetsDate: ${project.title}`)}`,
    project.dateLocation ? `LOCATION:${escapeIcs(project.dateLocation)}` : '',
    'BEGIN:VALARM',
    'TRIGGER:-PT2H',
    'ACTION:DISPLAY',
    'DESCRIPTION:یادآور قرار LetsDate',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].filter(Boolean);

  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `letsdate-${project.id}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const MyProjectsView: React.FC<MyProjectsViewProps> = ({
  onOpenProject,
  onCreateNew,
}) => {
  const { themes } = useAuth();
  const [projects, setProjects] = useState<InvitationProjectDTO[]>([]);
  const [loading, setLoading] = useState(true);

  // Share & stats modal state
  const [shareProject, setShareProject] = useState<InvitationProjectDTO | null>(null);
  const [shareTab, setShareTab] = useState<'link' | 'stats'>('link');
  const [shareLink, setShareLink] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [shareDateAt, setShareDateAt] = useState('');
  const [shareDateLocation, setShareDateLocation] = useState('');
  const [shareLoading, setShareLoading] = useState(false);
  const [savingShare, setSavingShare] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);
  const [shareNotice, setShareNotice] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [stats, setStats] = useState<InvitationProjectStatsDTO | null>(null);
  const [statsLoading, setStatsLoading] = useState(false);

  const loadProjects = async () => {
    setLoading(true);
    try {
      const res = await apiClient.listMyProjects();
      setProjects(res.items);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const handleQuickDownload = async (proj: InvitationProjectDTO) => {
    try {
      const out = await apiClient.exportHtml({ projectId: proj.id });
      triggerHtmlDownload(out.filename, out.html);
      await loadProjects();
    } catch (err: any) {
      alert(err?.message || 'خطا در دانلود فایل');
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('آیا از حذف این دعوت‌نامه مطمئن هستی؟')) return;
    try {
      await apiClient.deleteProject(id);
      setProjects((prev) => prev.filter((p) => p.id !== id));
    } catch (err: any) {
      alert(err?.message || 'خطا در حذف');
    }
  };

  const loadStats = async (projectId: number) => {
    setStatsLoading(true);
    try {
      const res = await apiClient.getProjectStats(projectId);
      setStats(res.stats);
      setProjects((prev) =>
        prev.map((p) =>
          p.id === projectId
            ? {
                ...p,
                viewsCount: res.stats.views,
                yesCount: res.stats.yesCount,
                responsesCount: res.stats.responsesCount,
                dateAt: res.stats.dateAt,
                dateLocation: res.stats.dateLocation,
              }
            : p
        )
      );
    } catch (err: any) {
      setShareError(err?.message || 'خطا در دریافت آمار');
    } finally {
      setStatsLoading(false);
    }
  };

  const openShareModal = async (project: InvitationProjectDTO, tab: 'link' | 'stats') => {
    setShareProject(project);
    setShareTab(tab);
    setShareError(null);
    setShareNotice(null);
    setCopied(false);
    setStats(null);
    setQrDataUrl('');
    setShareLink('');
    setShareDateAt(toLocalDateTimeInput(project.dateAt));
    setShareDateLocation(project.dateLocation || '');
    setShareLoading(true);

    try {
      const res = await apiClient.ensureShare(project.id);
      setShareProject(res.project);
      setProjects((prev) => prev.map((p) => (p.id === res.project.id ? res.project : p)));
      const url = `${window.location.origin}/i/${res.project.shareSlug}`;
      setShareLink(url);
      setShareDateAt(toLocalDateTimeInput(res.project.dateAt));
      setShareDateLocation(res.project.dateLocation || '');

      try {
        const QRCodeLib = await import('qrcode');
        const qr = await QRCodeLib.toDataURL(url, {
          width: 360,
          margin: 1,
          color: { dark: '#590907', light: '#ffffff' },
        });
        setQrDataUrl(qr);
      } catch {
        // QR failure shouldn't block sharing
      }

      await loadStats(res.project.id);
    } catch (err: any) {
      setShareError(err?.message || 'خطا در ساخت لینک اشتراک‌گذاری');
    } finally {
      setShareLoading(false);
    }
  };

  const closeShareModal = () => {
    setShareProject(null);
    setStats(null);
    setShareError(null);
    setShareNotice(null);
  };

  const handleSaveShareSettings = async () => {
    if (!shareProject) return;
    setSavingShare(true);
    setShareError(null);
    setShareNotice(null);
    try {
      const res = await apiClient.updateShareSettings(shareProject.id, {
        dateAt: fromLocalDateTimeInput(shareDateAt),
        dateLocation: shareDateLocation.trim() || null,
      });
      setShareProject(res.project);
      setProjects((prev) => prev.map((p) => (p.id === res.project.id ? res.project : p)));
      setShareNotice('زمان و مکان قرار ذخیره شد.');
      await loadStats(res.project.id);
    } catch (err: any) {
      setShareError(err?.message || 'خطا در ذخیره تنظیمات');
    } finally {
      setSavingShare(false);
    }
  };

  const handleCopyLink = async () => {
    if (!shareLink) return;
    try {
      await navigator.clipboard.writeText(shareLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setShareError('کپی خودکار ممکن نشد؛ لینک را دستی انتخاب و کپی کن.');
    }
  };

  const handleDownloadIcs = () => {
    if (!shareProject) return;
    const iso = fromLocalDateTimeInput(shareDateAt) || shareProject.dateAt;
    if (!iso) {
      setShareError('اول زمان قرار را مشخص و ذخیره کن.');
      return;
    }
    downloadIcsFile({ ...shareProject, dateLocation: shareDateLocation || shareProject.dateLocation }, iso);
    setShareNotice('فایل تقویم (ICS) آماده شد.');
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-7">
        <div>
          <h1 className="text-2xl font-black text-burgundy flex items-center gap-2">
            <FolderHeart className="w-6 h-6" />
            <span>دعوت‌نامه‌های من</span>
          </h1>
          <p className="text-sm text-sage-600 mt-1 leading-relaxed">
            هر زمان بخواهی می‌توانی دعوت‌نامه‌هایت را ویرایش کنی، لینک اختصاصی بسازی یا فایل
            HTML‌شان را دوباره دریافت کنی.
          </p>
        </div>

        <button
          type="button"
          onClick={onCreateNew}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-burgundy hover:bg-burgundy-600 text-sand-50 text-sm font-extrabold shadow-lg transition"
        >
          <Plus className="w-4 h-4" />
          <span>ساخت دعوت‌نامه جدید</span>
        </button>
      </div>

      {loading ? (
        <div className="p-12 text-center text-sage-600 font-bold">در حال بارگذاری دعوت‌نامه‌ها...</div>
      ) : projects.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-sand-300 shadow-sm">
          <Sparkles className="w-12 h-12 text-burgundy mx-auto mb-3 opacity-80" />
          <h3 className="text-lg font-extrabold text-burgundy mb-2">
            هنوز دعوت‌نامه‌ای نساخته‌ای
          </h3>
          <p className="text-sm text-sage-600 mb-6">
            اولین دعوت‌نامه‌ات را در چند دقیقه بساز و ذخیره کن تا همیشه در دسترست باشد.
          </p>
          <button
            type="button"
            onClick={onCreateNew}
            className="px-6 py-3 rounded-xl bg-burgundy text-sand-50 text-sm font-bold"
          >
            ساخت اولین دعوت‌نامه
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {projects.map((p) => {
            const theme = getThemeById(p.themeId, themes);
            const mech = BUTTON_MECHANICS.find((m) => m.id === p.mechanic);
            return (
              <div
                key={p.id}
                className="bg-white rounded-3xl p-5 border border-sand-300 shadow-sm hover:shadow-md transition flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2">
                      <span className="text-2xl">{theme.badgeEmoji}</span>
                      <div>
                        <h3 className="font-extrabold text-base text-burgundy-900">{p.title}</h3>
                        <span className="text-xs text-sage-600">
                          {p.senderName} ❤️ {p.partnerName}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1" dir="ltr">
                      {theme.previewSwatches.map((hex, idx) => (
                        <span
                          key={idx}
                          className="w-4 h-4 rounded-full border border-black/15"
                          style={{ background: hex }}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5 my-3">
                    <span className="text-[11px] px-2.5 py-1 rounded-full bg-sand-100 text-burgundy font-bold">
                      تم: {theme.nameFa.split('(')[0]}
                    </span>
                    <span className="text-[11px] px-2.5 py-1 rounded-full bg-sage-100 text-sage-700 font-semibold">
                      {mech?.emoji} {mech?.titleFa.split('(')[0]}
                    </span>
                    <span className="text-[11px] px-2.5 py-1 rounded-full bg-sand-50 border border-sand-200 text-burgundy-800 font-semibold">
                      {(p.config.questions || []).length} سوال بعد از «بله»
                    </span>
                  </div>

                  {p.shareSlug ? (
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-burgundy-800 mb-2">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-sand-50 border border-sand-200">
                        <Eye className="w-3.5 h-3.5" />
                        {p.viewsCount || 0} بازدید
                      </span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-burgundy-50 border border-burgundy/15 text-burgundy">
                        <Heart className="w-3.5 h-3.5" />
                        {p.yesCount || 0} بله
                      </span>
                      {p.dateAt && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800">
                          <CalendarDays className="w-3.5 h-3.5" />
                          {formatDateTime(p.dateAt)}
                        </span>
                      )}
                    </div>
                  ) : (
                    <div className="text-[11px] text-sage-600 mb-2">
                      <strong>{p.downloadsCount}</strong> بار دریافت شده
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 pt-3 border-t border-sand-200">
                  <button
                    type="button"
                    onClick={() => openShareModal(p, 'link')}
                    className="col-span-2 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-burgundy hover:bg-burgundy-600 text-sand-50 text-xs font-bold transition shadow-sm"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>اشتراک‌گذاری با لینک و QR</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openShareModal(p, 'stats')}
                    className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-sand-200 hover:bg-sand-300 text-burgundy text-xs font-bold transition"
                  >
                    <BarChart3 className="w-3.5 h-3.5" />
                    <span>پاسخ‌ها و آمار</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuickDownload(p)}
                    className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-burgundy-50 hover:bg-burgundy-100 text-burgundy text-xs font-bold transition"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>دریافت HTML</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenProject(p)}
                    className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-white border border-sage/40 hover:bg-sand-100 text-burgundy text-xs font-bold transition"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>ویرایش</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(p.id)}
                    className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-white border border-burgundy/20 text-burgundy hover:bg-burgundy-50 text-xs font-bold transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>حذف</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Share & Stats Modal */}
      {shareProject && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
          <div className="bg-sand-50 border border-sand-300 rounded-3xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="p-5 bg-burgundy text-sand-50 flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] text-sand-200/80 font-semibold mb-1">
                  اشتراک‌گذاری دعوت‌نامه
                </div>
                <h3 className="font-extrabold text-base flex items-center gap-2">
                  <span>{shareProject.partnerName || 'دعوت‌نامه'}</span>
                  <span className="text-xs font-medium text-sand-200/80 truncate max-w-[200px]">
                    {shareProject.title}
                  </span>
                </h3>
              </div>
              <button
                type="button"
                onClick={closeShareModal}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 transition"
                title="بستن"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 pt-4">
              <div className="flex p-1 rounded-2xl bg-sand-200/70 border border-sage/30">
                <button
                  type="button"
                  onClick={() => setShareTab('link')}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold transition ${
                    shareTab === 'link'
                      ? 'bg-burgundy text-sand-50 shadow-sm'
                      : 'text-burgundy-800 hover:bg-sand/50'
                  }`}
                >
                  <QrCode className="w-3.5 h-3.5" />
                  <span>لینک و QR</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShareTab('stats')}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold transition ${
                    shareTab === 'stats'
                      ? 'bg-burgundy text-sand-50 shadow-sm'
                      : 'text-burgundy-800 hover:bg-sand/50'
                  }`}
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  <span>پاسخ‌ها و آمار</span>
                </button>
              </div>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              {shareNotice && (
                <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold">
                  {shareNotice}
                </div>
              )}
              {shareError && (
                <div className="p-3 rounded-2xl bg-burgundy-50 border border-burgundy/20 text-burgundy text-xs font-bold">
                  {shareError}
                </div>
              )}

              {shareTab === 'link' && (
                <>
                  {shareLoading ? (
                    <div className="p-8 text-center text-sm font-bold text-sage-600">
                      در حال آماده‌سازی لینک و QR...
                    </div>
                  ) : (
                    <>
                      <div className="bg-white rounded-2xl border border-sand-300 p-4 flex flex-col sm:flex-row gap-4 items-center">
                        <div className="w-36 h-36 rounded-2xl bg-white border border-sand-200 p-2 flex items-center justify-center shrink-0 shadow-sm">
                          {qrDataUrl ? (
                            <img src={qrDataUrl} alt="QR Code" className="w-full h-full object-contain" />
                          ) : (
                            <QrCode className="w-10 h-10 text-sage-400" />
                          )}
                        </div>
                        <div className="flex-1 w-full min-w-0 space-y-2.5">
                          <div className="text-xs font-extrabold text-burgundy flex items-center gap-1.5">
                            <Share2 className="w-3.5 h-3.5" />
                            <span>لینک اختصاصی دعوت‌نامه</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              readOnly
                              dir="ltr"
                              value={shareLink}
                              onFocus={(e) => e.currentTarget.select()}
                              className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-sand-50 border border-sage/40 text-[11px] font-mono text-left"
                            />
                            <button
                              type="button"
                              onClick={handleCopyLink}
                              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-burgundy text-sand-50 hover:bg-burgundy-600 text-[11px] font-bold shrink-0 transition"
                            >
                              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                              <span>{copied ? 'کپی شد' : 'کپی'}</span>
                            </button>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <a
                              href={shareLink}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-sand-100 hover:bg-sand-200 text-burgundy text-[11px] font-bold"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span>باز کردن لینک</span>
                            </a>
                            {qrDataUrl && (
                              <a
                                href={qrDataUrl}
                                download={`letsdate-qr-${shareProject.id}.png`}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-sand-100 hover:bg-sand-200 text-burgundy text-[11px] font-bold"
                              >
                                <Download className="w-3.5 h-3.5" />
                                <span>دانلود QR</span>
                              </a>
                            )}
                          </div>
                          <p className="text-[11px] text-sage-600 leading-relaxed">
                            این لینک را برای طرف مقابلت بفرست؛ بازدیدها و پاسخ‌های «بله» در تب
                            «پاسخ‌ها و آمار» ثبت می‌شود.
                          </p>
                        </div>
                      </div>

                      <div className="bg-white rounded-2xl border border-sand-300 p-4 space-y-3">
                        <div>
                          <h4 className="text-xs font-extrabold text-burgundy flex items-center gap-1.5">
                            <CalendarDays className="w-3.5 h-3.5" />
                            <span>زمان و مکان قرار (اختیاری)</span>
                          </h4>
                          <p className="text-[11px] text-sage-600 mt-1 leading-relaxed">
                            با ثبت زمان قرار، ۲۴ ساعت قبل یادآور برایت ارسال می‌شود و می‌توانی
                            رویداد را به تقویم گوشی‌ات اضافه کنی.
                          </p>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] font-bold text-burgundy-800 mb-1">
                              تاریخ و ساعت قرار
                            </label>
                            <input
                              type="datetime-local"
                              value={shareDateAt}
                              onChange={(e) => setShareDateAt(e.target.value)}
                              className="w-full px-3 py-2.5 rounded-xl bg-sand-50 border border-sage/40 text-xs font-semibold focus:border-burgundy outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-burgundy-800 mb-1">
                              مکان قرار
                            </label>
                            <div className="relative">
                              <MapPin className="w-3.5 h-3.5 text-sage-600 absolute right-3 top-3" />
                              <input
                                type="text"
                                value={shareDateLocation}
                                onChange={(e) => setShareDateLocation(e.target.value)}
                                placeholder="مثلاً: کافه دنج نزدیک میدون"
                                className="w-full pr-9 pl-3 py-2.5 rounded-xl bg-sand-50 border border-sage/40 text-xs font-semibold focus:border-burgundy outline-none"
                              />
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={savingShare}
                            onClick={handleSaveShareSettings}
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-burgundy text-sand-50 hover:bg-burgundy-600 text-xs font-bold transition disabled:opacity-60"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>{savingShare ? 'در حال ذخیره...' : 'ذخیره تنظیمات'}</span>
                          </button>
                          {(shareDateAt || shareProject.dateAt) && (
                            <button
                              type="button"
                              onClick={handleDownloadIcs}
                              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-sand-200 hover:bg-sand-300 text-burgundy text-xs font-bold transition"
                            >
                              <CalendarDays className="w-3.5 h-3.5" />
                              <span>افزودن به تقویم (ICS)</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </>
              )}

              {shareTab === 'stats' && (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs text-sage-600 leading-relaxed">
                      آمار زنده لینک اشتراک‌گذاری
                    </p>
                    <button
                      type="button"
                      onClick={() => loadStats(shareProject.id)}
                      disabled={statsLoading}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-sage/40 hover:bg-sand-100 text-burgundy text-[11px] font-bold transition disabled:opacity-60"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${statsLoading ? 'animate-spin' : ''}`} />
                      <span>بروزرسانی</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="bg-white rounded-2xl border border-sand-300 p-4">
                      <div className="text-[11px] font-bold text-sage-600 flex items-center gap-1">
                        <Eye className="w-3.5 h-3.5" />
                        <span>بازدید</span>
                      </div>
                      <div className="text-2xl font-black text-burgundy mt-1">
                        {stats?.views ?? shareProject.viewsCount ?? 0}
                      </div>
                    </div>
                    <div className="bg-white rounded-2xl border border-sand-300 p-4">
                      <div className="text-[11px] font-bold text-sage-600 flex items-center gap-1">
                        <Heart className="w-3.5 h-3.5" />
                        <span>جواب «بله»</span>
                      </div>
                      <div className="text-2xl font-black text-burgundy mt-1">
                        {stats?.yesCount ?? shareProject.yesCount ?? 0}
                      </div>
                    </div>
                    <div className="bg-white rounded-2xl border border-sand-300 p-4">
                      <div className="text-[11px] font-bold text-sage-600 flex items-center gap-1">
                        <BarChart3 className="w-3.5 h-3.5" />
                        <span>نرخ پاسخ</span>
                      </div>
                      <div className="text-2xl font-black text-burgundy mt-1">
                        {stats?.conversionRate ?? 0}%
                      </div>
                    </div>
                    <div className="bg-white rounded-2xl border border-sand-300 p-4">
                      <div className="text-[11px] font-bold text-sage-600 flex items-center gap-1">
                        <MessageSquareHeart className="w-3.5 h-3.5" />
                        <span>پاسخ ثبت‌شده</span>
                      </div>
                      <div className="text-2xl font-black text-burgundy mt-1">
                        {stats?.responsesCount ?? shareProject.responsesCount ?? 0}
                      </div>
                    </div>
                  </div>

                  {stats?.dateAt && (
                    <div className="bg-white rounded-2xl border border-sand-300 p-4 flex flex-wrap items-center justify-between gap-3">
                      <div className="text-xs font-bold text-burgundy-900 space-y-1">
                        <div className="flex items-center gap-1.5">
                          <CalendarDays className="w-3.5 h-3.5" />
                          <span>{formatDateTime(stats.dateAt)}</span>
                        </div>
                        {stats.dateLocation && (
                          <div className="flex items-center gap-1.5 text-sage-700 font-semibold">
                            <MapPin className="w-3.5 h-3.5" />
                            <span>{stats.dateLocation}</span>
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={handleDownloadIcs}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sand-200 hover:bg-sand-300 text-burgundy text-[11px] font-bold transition"
                      >
                        <CalendarDays className="w-3.5 h-3.5" />
                        <span>افزودن به تقویم</span>
                      </button>
                    </div>
                  )}

                  {statsLoading && !stats ? (
                    <div className="p-8 text-center text-sm font-bold text-sage-600">
                      در حال دریافت پاسخ‌ها...
                    </div>
                  ) : !stats || stats.responses.length === 0 ? (
                    <div className="p-8 text-center rounded-2xl bg-white border border-dashed border-sage/50">
                      <Sparkles className="w-8 h-8 text-burgundy mx-auto mb-2 opacity-70" />
                      <div className="text-sm font-bold text-burgundy mb-1">
                        هنوز پاسخی ثبت نشده
                      </div>
                      <p className="text-xs text-sage-600 leading-relaxed">
                        لینک را برای طرف مقابلت بفرست؛ به محض زدن «بله» و پاسخ سؤال‌ها، اینجا
                        می‌بینی‌شان.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="text-xs font-extrabold text-burgundy flex items-center gap-1.5">
                        <MessageSquareHeart className="w-4 h-4" />
                        <span>پاسخ‌های دریافتی ({stats.responses.length})</span>
                      </div>
                      {stats.responses.map((resp, idx) => {
                        const entries = Object.values(resp.answers || {});
                        return (
                          <div
                            key={resp.id}
                            className="bg-white rounded-2xl border border-sand-300 p-4 space-y-2.5"
                          >
                            <div className="flex items-center justify-between gap-2 text-[11px]">
                              <span className="inline-flex items-center gap-1 font-extrabold text-burgundy">
                                <Heart className="w-3.5 h-3.5" />
                                <span>پاسخ «بله» #{stats.responses.length - idx}</span>
                              </span>
                              <span className="inline-flex items-center gap-1 text-sage-600 font-semibold">
                                <Clock className="w-3 h-3" />
                                <span>{formatResponseTime(resp.createdAt)}</span>
                              </span>
                            </div>
                            {entries.length === 0 ? (
                              <div className="text-[11px] text-sage-600">
                                بدون پاسخ به سوال‌ها
                              </div>
                            ) : (
                              <div className="space-y-1.5">
                                {entries.map((entry, i) => (
                                  <div
                                    key={i}
                                    className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[11px] bg-sand-50 rounded-xl px-3 py-2"
                                  >
                                    <span className="text-sage-600 font-semibold">
                                      {entry.title || 'پرسش'}
                                    </span>
                                    <span className="font-bold text-burgundy-900 sm:text-left">
                                      {Array.isArray(entry.answer)
                                        ? entry.answer.join('، ')
                                        : entry.answer}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
