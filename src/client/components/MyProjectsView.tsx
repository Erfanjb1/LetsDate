import React, { useEffect, useState } from 'react';
import {
  Download,
  Edit3,
  Trash2,
  Plus,
  FolderHeart,
  Sparkles,
} from 'lucide-react';
import type { InvitationProjectDTO } from '../../shared/types/domain';
import { getThemeById } from '../../shared/themes/themeRegistry';
import { BUTTON_MECHANICS } from '../../shared/generator/mechanicStrategies';
import { apiClient, triggerHtmlDownload } from '../api/client';
import { useAuth } from '../context/AuthContext';

interface MyProjectsViewProps {
  onOpenProject: (project: InvitationProjectDTO) => void;
  onCreateNew: () => void;
}

export const MyProjectsView: React.FC<MyProjectsViewProps> = ({
  onOpenProject,
  onCreateNew,
}) => {
  const { themes } = useAuth();
  const [projects, setProjects] = useState<InvitationProjectDTO[]>([]);
  const [loading, setLoading] = useState(true);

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
    if (!window.confirm('آیا از حذف این دعوت‌نامه مطمئن هستید؟')) return;
    try {
      await apiClient.deleteProject(id);
      setProjects((prev) => prev.filter((p) => p.id !== id));
    } catch (err: any) {
      alert(err?.message || 'خطا در حذف');
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-7">
        <div>
          <h1 className="text-2xl font-black text-burgundy flex items-center gap-2">
            <FolderHeart className="w-6 h-6" />
            <span>دعوت‌نامه‌های ذخیره‌شده من</span>
          </h1>
          <p className="text-sm text-sage-600 mt-1">
            هر زمان بخواهید می‌توانید قالب‌های خود را ویرایش کنید، تمش را تغییر دهید و دوباره خروجی
            HTML بگیرید.
          </p>
        </div>

        <button
          type="button"
          onClick={onCreateNew}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-burgundy hover:bg-burgundy-600 text-sand-50 text-sm font-extrabold shadow-lg transition"
        >
          <Plus className="w-4 h-4" />
          <span>طراحی دعوت‌نامه جدید</span>
        </button>
      </div>

      {loading ? (
        <div className="p-12 text-center text-sage-600 font-bold">در حال بارگذاری پروژه‌ها...</div>
      ) : projects.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-sand-300 shadow-sm">
          <Sparkles className="w-12 h-12 text-burgundy mx-auto mb-3 opacity-80" />
          <h3 className="text-lg font-extrabold text-burgundy mb-2">
            هنوز دعوت‌نامه‌ای ذخیره نکرده‌اید
          </h3>
          <p className="text-sm text-sage-600 mb-6">
            همین حالا اولین دعوت‌نامه تعاملی خود را با تم دلخواه بسازید!
          </p>
          <button
            type="button"
            onClick={onCreateNew}
            className="px-6 py-3 rounded-xl bg-burgundy text-sand-50 text-sm font-bold"
          >
            ورود به استودیو طراحی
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
                      {(p.config.questions || []).length} سوال پس از بله
                    </span>
                  </div>

                  <div className="text-[11px] text-sage-600">
                    تعداد دانلود HTML: <strong>{p.downloadsCount}</strong> بار
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-sand-200">
                  <button
                    type="button"
                    onClick={() => onOpenProject(p)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-sand-200 hover:bg-sand-300 text-burgundy text-xs font-bold transition"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>ویرایش در استودیو</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuickDownload(p)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-burgundy hover:bg-burgundy-600 text-sand-50 text-xs font-bold transition"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>دانلود HTML</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(p.id)}
                    className="p-2.5 rounded-xl bg-burgundy-50 text-burgundy hover:bg-burgundy-100 transition"
                    title="حذف"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
