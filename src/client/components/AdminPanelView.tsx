import React, { useCallback, useEffect, useState } from 'react';
import {
  Users,
  Search,
  ShieldAlert,
  CheckCircle2,
  KeyRound,
  FolderHeart,
  BookOpenCheck,
  Plus,
  Trash2,
  Download,
  Eye,
  X,
} from 'lucide-react';
import type {
  InvitationProjectDTO,
  PaginatedResult,
  PlatformStatsDTO,
  PresetQuestionDTO,
  QuestionType,
  TemplateLanguage,
  UserDTO,
  UserRole,
} from '../../shared/types/domain';
import { generateStandaloneInvitationHtml } from '../../shared/generator/standaloneHtmlBuilder';
import { apiClient, triggerHtmlDownload } from '../api/client';
import { useAuth } from '../context/AuthContext';

export const AdminPanelView: React.FC = () => {
  const { user: currentUser, refreshCatalog, themes } = useAuth();
  const [subTab, setSubTab] = useState<'users' | 'projects' | 'presets'>('users');
  const [stats, setStats] = useState<PlatformStatsDTO | null>(null);

  // Users filter & pagination state (designed for 1,000+ users)
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [genderFilter, setGenderFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [usersData, setUsersData] = useState<PaginatedResult<UserDTO> | null>(null);
  const [loadingUsers, setLoadingUsers] = useState(false);

  // Reset Password Modal
  const [resetTarget, setResetTarget] = useState<UserDTO | null>(null);
  const [newPasswordInput, setNewPasswordInput] = useState('');

  // Projects inspection
  const [projPage, setProjPage] = useState(1);
  const [projSearch, setProjSearch] = useState('');
  const [projectsData, setProjectsData] =
    useState<PaginatedResult<InvitationProjectDTO> | null>(null);
  const [previewProject, setPreviewProject] = useState<InvitationProjectDTO | null>(null);

  // Ready-made Presets Manager
  const [presetsList, setPresetsList] = useState<PresetQuestionDTO[]>([]);
  const [newPresetTitle, setNewPresetTitle] = useState('');
  const [newPresetCategory, setNewPresetCategory] = useState('مکان قرار');
  const [newPresetEmoji, setNewPresetEmoji] = useState('📍');
  const [newPresetLang, setNewPresetLang] = useState<TemplateLanguage>('fa');
  const [newPresetType, setNewPresetType] = useState<QuestionType>('single');
  const [newPresetOptsText, setNewPresetOptsText] = useState(
    '☕|کافه دنج و قهوه\n🍝|رستوران ایتالیایی\n🌙|پیاده‌روی شبانه'
  );

  const [notice, setNotice] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 3500);
  };

  const fetchStatsAndUsers = useCallback(async () => {
    setLoadingUsers(true);
    try {
      const [st, us] = await Promise.all([
        apiClient.getAdminStats(),
        apiClient.listUsers({
          search,
          role: roleFilter,
          status: statusFilter,
          gender: genderFilter,
          page,
          pageSize,
        }),
      ]);
      setStats(st);
      setUsersData(us);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingUsers(false);
    }
  }, [search, roleFilter, statusFilter, genderFilter, page, pageSize]);

  useEffect(() => {
    fetchStatsAndUsers();
  }, [fetchStatsAndUsers]);

  const fetchAllProjects = useCallback(async () => {
    try {
      const res = await apiClient.listAllProjects(projPage, 12, projSearch);
      setProjectsData(res);
    } catch (err) {
      console.error(err);
    }
  }, [projPage, projSearch]);

  const fetchPresets = useCallback(async () => {
    try {
      const res = await apiClient.listAdminPresets();
      setPresetsList(res.items);
    } catch (err) {
      console.error(err);
    }
  }, []);

  useEffect(() => {
    if (subTab === 'projects') fetchAllProjects();
    if (subTab === 'presets') fetchPresets();
  }, [subTab, fetchAllProjects, fetchPresets]);

  const handleToggleUserStatus = async (u: UserDTO) => {
    const nextStatus = u.status === 'active' ? 'suspended' : 'active';
    try {
      await apiClient.setUserStatus(u.id, nextStatus);
      showToast(
        `وضعیت کاربر «${u.name}» به ${nextStatus === 'active' ? 'فعال' : 'مسدود'} تغییر یافت.`
      );
      await fetchStatsAndUsers();
    } catch (err: any) {
      alert(err?.message || 'خطا در تغییر وضعیت');
    }
  };

  const handleRoleChangeBySuper = async (u: UserDTO, role: UserRole) => {
    try {
      await apiClient.changeUserRole(u.id, role);
      showToast(`نقش «${u.name}» به ${role} تغییر کرد ✨`);
      await fetchStatsAndUsers();
    } catch (err: any) {
      alert(err?.message || 'خطا در تغییر نقش');
    }
  };

  const handleConfirmResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    try {
      await apiClient.resetUserPassword(resetTarget.id, newPasswordInput);
      showToast(`رمز عبور «${resetTarget.name}» با موفقیت بازنشانی شد.`);
      setResetTarget(null);
      setNewPasswordInput('');
    } catch (err: any) {
      alert(err?.message || 'خطا در بازنشانی رمز');
    }
  };

  const handleCreatePreset = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const parsedOptions =
        newPresetType === 'text'
          ? []
          : newPresetOptsText
              .split('\n')
              .map((line) => line.trim())
              .filter(Boolean)
              .map((line, idx) => {
                const [em, ...rest] = line.split('|');
                const hasPipe = rest.length > 0;
                return {
                  id: `p-opt-${Date.now()}-${idx}`,
                  emoji: hasPipe ? em.trim() : '✨',
                  label: hasPipe ? rest.join('|').trim() : line,
                };
              });

      await apiClient.createPreset({
        category: newPresetCategory,
        language: newPresetLang,
        emoji: newPresetEmoji || '✨',
        title: newPresetTitle,
        subtitle: '',
        type: newPresetType,
        options: parsedOptions,
      });
      setNewPresetTitle('');
      await fetchPresets();
      await refreshCatalog();
      showToast('سوال آماده جدید به بانک سوالات سایت اضافه شد ✨');
    } catch (err: any) {
      alert(err?.message || 'خطا در ثبت سوال آماده');
    }
  };

  const isSuper = currentUser?.role === 'super_admin';

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-7 space-y-6">
      {/* Header & KPI Metrics */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-burgundy flex items-center gap-2">
            <Users className="w-6 h-6" />
            <span>پنل مدیریت کاربران و محتوای سایت (ادمین)</span>
          </h1>
          <p className="text-xs sm:text-sm text-sage-600 mt-1">
            جستجو، فیلتر و صفحه‌بندی بهینه سمت سرور (SQLite Indexed) مناسب مدیریت ۱۰۰۰+ کاربر همزمان
          </p>
        </div>

        {/* Sub-navigation */}
        <div className="flex p-1.5 rounded-2xl bg-sand-200/80 border border-sage/30 self-start">
          <button
            type="button"
            onClick={() => setSubTab('users')}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold transition ${
              subTab === 'users' ? 'bg-burgundy text-sand-50 shadow-sm' : 'text-burgundy-900'
            }`}
          >
            مدیریت کاربران ({stats?.totalUsers ?? '...'})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('projects')}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold transition ${
              subTab === 'projects' ? 'bg-burgundy text-sand-50 shadow-sm' : 'text-burgundy-900'
            }`}
          >
            پروژه‌های کاربران ({stats?.totalProjects ?? '...'})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('presets')}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold transition ${
              subTab === 'presets' ? 'bg-burgundy text-sand-50 shadow-sm' : 'text-burgundy-900'
            }`}
          >
            بانک سوالات آماده
          </button>
        </div>
      </div>

      {notice && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm font-bold">
          {notice}
        </div>
      )}

      {/* KPI Cards */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-3xl border border-sand-300 shadow-sm">
            <div className="text-xs font-bold text-sage-600 mb-1">کل کاربران ثبت‌نامی</div>
            <div className="text-3xl font-black text-burgundy">{stats.totalUsers}</div>
            <div className="text-[11px] text-emerald-700 font-semibold mt-1">
              {stats.activeUsers} فعال • {stats.suspendedUsers} مسدود
            </div>
          </div>
          <div className="bg-white p-5 rounded-3xl border border-sand-300 shadow-sm">
            <div className="text-xs font-bold text-sage-600 mb-1">تیم مدیریت سیستم</div>
            <div className="text-3xl font-black text-burgundy">
              {stats.totalAdmins + stats.totalSuperAdmins}
            </div>
            <div className="text-[11px] text-sage-600 font-semibold mt-1">
              {stats.totalSuperAdmins} سوپر ادمین • {stats.totalAdmins} ادمین
            </div>
          </div>
          <div className="bg-white p-5 rounded-3xl border border-sand-300 shadow-sm">
            <div className="text-xs font-bold text-sage-600 mb-1">کل دعوت‌نامه‌های ساخته‌شده</div>
            <div className="text-3xl font-black text-burgundy">{stats.totalProjects}</div>
            <div className="text-[11px] text-sage-600 font-semibold mt-1">ذخیره‌شده در SQLite</div>
          </div>
          <div className="bg-white p-5 rounded-3xl border border-sand-300 shadow-sm">
            <div className="text-xs font-bold text-sage-600 mb-1">خروجی‌های HTML دانلودشده</div>
            <div className="text-3xl font-black text-burgundy">{stats.totalDownloads}</div>
            <div className="text-[11px] text-sage-600 font-semibold mt-1">فایل تک‌صفحه‌ای مستقل</div>
          </div>
        </div>
      )}

      {/* TAB 1: USER MANAGEMENT TABLE */}
      {subTab === 'users' && (
        <div className="bg-white rounded-3xl border border-sand-300 shadow-sm overflow-hidden">
          {/* Filters Toolbar */}
          <div className="p-4 sm:p-5 bg-sand-50 border-b border-sand-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="lg:col-span-2 relative">
              <Search className="w-4 h-4 text-sage-600 absolute right-3.5 top-3" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="جستجوی فوری نام یا ایمیل کاربر..."
                className="w-full pr-10 pl-3 py-2.5 rounded-xl bg-white border border-sage/40 text-xs font-semibold outline-none focus:border-burgundy"
              />
            </div>

            <select
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2.5 rounded-xl bg-white border border-sage/40 text-xs font-bold text-burgundy-900"
            >
              <option value="all">همه نقش‌ها</option>
              <option value="user">کاربران عادی</option>
              <option value="admin">ادمین‌ها</option>
              <option value="super_admin">سوپر ادمین‌ها</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2.5 rounded-xl bg-white border border-sage/40 text-xs font-bold text-burgundy-900"
            >
              <option value="all">همه وضعیت‌ها</option>
              <option value="active">حساب‌های فعال</option>
              <option value="suspended">حساب‌های مسدود</option>
            </select>

            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="px-3 py-2.5 rounded-xl bg-white border border-sage/40 text-xs font-bold text-burgundy-900"
            >
              <option value={15}>۱۵ کاربر در صفحه</option>
              <option value={30}>۳۰ کاربر در صفحه</option>
              <option value={50}>۵۰ کاربر در صفحه</option>
              <option value={100}>۱۰۰ کاربر در صفحه</option>
            </select>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-sand-100/80 text-burgundy font-extrabold border-b border-sand-200">
                <tr>
                  <th className="py-3.5 px-4">#</th>
                  <th className="py-3.5 px-4">نام و جنسیت</th>
                  <th className="py-3.5 px-4">ایمیل</th>
                  <th className="py-3.5 px-4">نقش دسترسی</th>
                  <th className="py-3.5 px-4">وضعیت</th>
                  <th className="py-3.5 px-4">پروژه / دانلود</th>
                  <th className="py-3.5 px-4">عملیات مدیریت</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand-100">
                {loadingUsers ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-sage-600 font-bold">
                      در حال دریافت لیست کاربران...
                    </td>
                  </tr>
                ) : !usersData || usersData.items.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-sage-600 font-bold">
                      هیچ کاربری مطابق فیلتر یافت نشد.
                    </td>
                  </tr>
                ) : (
                  usersData.items.map((u) => {
                    const canManageTarget =
                      isSuper || (currentUser?.role === 'admin' && u.role === 'user');
                    const isSelf = currentUser?.id === u.id;

                    return (
                      <tr key={u.id} className="hover:bg-sand-50/60 transition">
                        <td className="py-3.5 px-4 font-bold text-sage-600">{u.id}</td>
                        <td className="py-3.5 px-4">
                          <div className="font-extrabold text-burgundy-900">{u.name}</div>
                          <div className="text-[11px] text-sage-600">
                            {u.gender === 'male'
                              ? 'آقا 🙋‍♂️'
                              : u.gender === 'female'
                              ? 'خانم 🙋‍♀️'
                              : 'ثبت‌نشده'}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-left" dir="ltr">
                          {u.email}
                        </td>
                        <td className="py-3.5 px-4">
                          {isSuper && !isSelf ? (
                            <select
                              value={u.role}
                              onChange={(e) =>
                                handleRoleChangeBySuper(u, e.target.value as UserRole)
                              }
                              className="px-2.5 py-1 rounded-lg bg-sand-100 border border-sand-300 text-burgundy font-bold text-xs"
                            >
                              <option value="user">کاربر عادی</option>
                              <option value="admin">ادمین سایت</option>
                              <option value="super_admin">سوپر ادمین ۱۰۰٪</option>
                            </select>
                          ) : (
                            <span
                              className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                                u.role === 'super_admin'
                                  ? 'bg-burgundy text-sand-50'
                                  : u.role === 'admin'
                                  ? 'bg-sand-300 text-burgundy'
                                  : 'bg-sage-100 text-sage-700'
                              }`}
                            >
                              {u.role === 'super_admin'
                                ? 'سوپر ادمین'
                                : u.role === 'admin'
                                ? 'ادمین'
                                : 'کاربر'}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          {u.status === 'active' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 font-bold text-[11px]">
                              <CheckCircle2 className="w-3 h-3" />
                              فعال
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-burgundy-50 text-burgundy font-bold text-[11px]">
                              <ShieldAlert className="w-3 h-3" />
                              مسدود
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-bold text-burgundy-800">
                          {u.projectsCount || 0} قالب / {u.downloadsCount || 0} دانلود
                        </td>
                        <td className="py-3.5 px-4">
                          {canManageTarget && !isSelf ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleToggleUserStatus(u)}
                                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition ${
                                  u.status === 'active'
                                    ? 'bg-burgundy-50 text-burgundy hover:bg-burgundy-100'
                                    : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                                }`}
                              >
                                {u.status === 'active' ? 'مسدودسازی' : 'فعال‌سازی'}
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setResetTarget(u);
                                  setNewPasswordInput('');
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sand-200 hover:bg-sand-300 text-burgundy text-[11px] font-bold"
                                title="تغییر رمز عبور کاربر"
                              >
                                <KeyRound className="w-3 h-3" />
                                <span>رمز جدید</span>
                              </button>
                            </div>
                          ) : (
                            <span className="text-[11px] text-sage-500">
                              {isSelf ? 'حساب فعلی شما' : 'محافظت‌شده'}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          {usersData && usersData.totalPages > 1 && (
            <div className="px-5 py-3.5 bg-sand-50 border-t border-sand-200 flex items-center justify-between text-xs">
              <span className="text-sage-700 font-bold">
                صفحه {usersData.page} از {usersData.totalPages} (مجموع {usersData.total} کاربر)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="px-3 py-1.5 rounded-lg bg-white border border-sage/40 font-bold disabled:opacity-40"
                >
                  صفحه قبل
                </button>
                <button
                  type="button"
                  disabled={page >= usersData.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="px-3 py-1.5 rounded-lg bg-white border border-sage/40 font-bold disabled:opacity-40"
                >
                  صفحه بعد
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: ALL USER INVITATION PROJECTS */}
      {subTab === 'projects' && (
        <div className="bg-white rounded-3xl border border-sand-300 shadow-sm p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h3 className="font-extrabold text-base text-burgundy flex items-center gap-2">
              <FolderHeart className="w-5 h-5" />
              <span>تمامی دعوت‌نامه‌های ساخته‌شده توسط کاربران</span>
            </h3>
            <input
              type="text"
              value={projSearch}
              onChange={(e) => {
                setProjSearch(e.target.value);
                setProjPage(1);
              }}
              placeholder="جستجوی نام کاربر، نام مخاطب یا عنوان..."
              className="w-full sm:w-72 px-3.5 py-2 rounded-xl bg-sand-50 border border-sage/40 text-xs font-semibold"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {(projectsData?.items || []).map((proj) => (
              <div
                key={proj.id}
                className="p-4 rounded-2xl bg-sand-50/70 border border-sand-300 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="font-extrabold text-sm text-burgundy-900">{proj.title}</div>
                  <div className="text-xs text-sage-700 mt-0.5">
                    سازنده: <strong>{proj.userName}</strong> ({proj.userEmail})
                  </div>
                  <div className="text-xs text-burgundy mt-1 font-semibold">
                    {proj.senderName} ❤️ {proj.partnerName} • تم: {proj.themeId}
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-sand-200">
                  <button
                    type="button"
                    onClick={() => setPreviewProject(proj)}
                    className="flex-1 inline-flex items-center justify-center gap-1 py-2 rounded-xl bg-white border border-sage/40 text-burgundy text-xs font-bold"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>پیش‌نمایش</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const out = await apiClient.exportHtml({ projectId: proj.id });
                      triggerHtmlDownload(out.filename, out.html);
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1 py-2 rounded-xl bg-burgundy text-sand-50 text-xs font-bold"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>خروجی HTML</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: READY-MADE QUESTIONS BANK MANAGER */}
      {subTab === 'presets' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-white rounded-3xl p-5 border border-sand-300 shadow-sm">
            <h3 className="font-extrabold text-base text-burgundy mb-4 flex items-center gap-2">
              <Plus className="w-5 h-5" />
              <span>افزودن سوال آماده جدید برای کاربران</span>
            </h3>
            <form onSubmit={handleCreatePreset} className="space-y-3.5">
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-sage-700 mb-1">ایموجی</label>
                  <input
                    type="text"
                    value={newPresetEmoji}
                    onChange={(e) => setNewPresetEmoji(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-sand-50 border border-sage/40 text-center"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-[11px] font-bold text-sage-700 mb-1">دسته‌بندی</label>
                  <input
                    type="text"
                    required
                    value={newPresetCategory}
                    onChange={(e) => setNewPresetCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-sand-50 border border-sage/40 text-xs font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-sage-700 mb-1">زبان</label>
                  <select
                    value={newPresetLang}
                    onChange={(e) => setNewPresetLang(e.target.value as TemplateLanguage)}
                    className="w-full px-3 py-2 rounded-xl bg-sand-50 border border-sage/40 text-xs font-bold"
                  >
                    <option value="fa">فارسی</option>
                    <option value="en">English</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-sage-700 mb-1">نوع سوال</label>
                  <select
                    value={newPresetType}
                    onChange={(e) => setNewPresetType(e.target.value as QuestionType)}
                    className="w-full px-3 py-2 rounded-xl bg-sand-50 border border-sage/40 text-xs font-bold"
                  >
                    <option value="single">تک‌گزینه‌ای</option>
                    <option value="multiple">چندگزینه‌ای</option>
                    <option value="text">متنی کوتاه</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-sage-700 mb-1">متن سوال</label>
                <input
                  type="text"
                  required
                  value={newPresetTitle}
                  onChange={(e) => setNewPresetTitle(e.target.value)}
                  placeholder="مثلاً: دوست داری بعد از شام کجا قدم بزنیم؟"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-sand-50 border border-sage/40 text-xs font-bold"
                />
              </div>

              {newPresetType !== 'text' && (
                <div>
                  <label className="block text-[11px] font-bold text-sage-700 mb-1">
                    گزینه‌ها (هر خط به فرمت ایموجی|متن گزینه)
                  </label>
                  <textarea
                    rows={4}
                    value={newPresetOptsText}
                    onChange={(e) => setNewPresetOptsText(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-sand-50 border border-sage/40 text-xs"
                  />
                </div>
              )}

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-burgundy text-sand-50 text-xs font-extrabold shadow"
              >
                ذخیره در بانک سوالات آماده سایت
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 bg-white rounded-3xl p-5 border border-sand-300 shadow-sm space-y-3">
            <h3 className="font-extrabold text-base text-burgundy flex items-center gap-2">
              <BookOpenCheck className="w-5 h-5" />
              <span>لیست سوالات آماده فعال در استودیو ({presetsList.length})</span>
            </h3>
            <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
              {presetsList.map((p) => (
                <div
                  key={p.id}
                  className="p-3.5 rounded-2xl bg-sand-50 border border-sand-200 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-xs font-extrabold text-burgundy-900">
                      {p.emoji} {p.title}
                    </div>
                    <div className="text-[11px] text-sage-600 mt-0.5">
                      دسته: {p.category} • زبان: {p.language === 'fa' ? 'فارسی' : 'English'} •{' '}
                      {p.options.length} گزینه
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await apiClient.deletePreset(p.id);
                      await fetchPresets();
                      await refreshCatalog();
                    }}
                    className="p-2 rounded-xl bg-burgundy-50 text-burgundy hover:bg-burgundy-100"
                    title="حذف سوال آماده"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Password Reset Modal */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-sand-50 border border-sand-300 rounded-3xl w-full max-w-sm p-6 shadow-2xl">
            <h3 className="font-extrabold text-base text-burgundy mb-2">
              بازنشانی رمز عبور کاربر
            </h3>
            <p className="text-xs text-sage-700 mb-4">
              رمز عبور جدید برای <strong>{resetTarget.name}</strong> ({resetTarget.email}) وارد
              کنید:
            </p>
            <form onSubmit={handleConfirmResetPassword} className="space-y-4">
              <input
                type="text"
                required
                minLength={6}
                dir="ltr"
                value={newPasswordInput}
                onChange={(e) => setNewPasswordInput(e.target.value)}
                placeholder="رمز جدید (حداقل ۶ کاراکتر)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-sage/40 text-sm text-left"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
                  className="px-4 py-2 rounded-xl bg-sand-200 text-burgundy text-xs font-bold"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-burgundy text-sand-50 text-xs font-bold"
                >
                  ثبت رمز جدید
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Project Live Preview Modal */}
      {previewProject && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-xl h-[82vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-5 py-3.5 bg-burgundy text-sand-50 flex items-center justify-between">
              <span className="text-xs font-extrabold">{previewProject.title}</span>
              <button
                type="button"
                onClick={() => setPreviewProject(null)}
                className="p-1 rounded-lg hover:bg-white/15"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <iframe
              title="Admin Project Preview"
              srcDoc={generateStandaloneInvitationHtml(previewProject.config, themes)}
              className="flex-1 w-full border-0"
              sandbox="allow-scripts"
            />
          </div>
        </div>
      )}
    </div>
  );
};
