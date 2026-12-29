import React, { useCallback, useEffect, useState } from 'react';
import {
  Crown,
  UserPlus,
  Settings,
  Palette,
  ScrollText,
  FileSpreadsheet,
  Trash2,
  Check,
} from 'lucide-react';
import type {
  AuditLogDTO,
  Gender,
  PaginatedResult,
  SystemSettingsDTO,
  ThemePalette,
  UserDTO,
  UserRole,
} from '../../shared/types/domain';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';

export const SuperAdminPanelView: React.FC = () => {
  const { user: currentUser, refreshCatalog } = useAuth();
  const [tab, setTab] = useState<'accounts' | 'themes' | 'settings' | 'logs'>('accounts');
  const [banner, setBanner] = useState<string | null>(null);

  // Create Account State
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('admin');
  const [newGender, setNewGender] = useState<Gender>('male');
  const [usersList, setUsersList] = useState<UserDTO[]>([]);

  // Themes State
  const [allThemes, setAllThemes] = useState<ThemePalette[]>([]);

  // Global Settings State
  const [sysSettings, setSysSettings] = useState<SystemSettingsDTO | null>(null);

  // Audit Logs State
  const [logsPage, setLogsPage] = useState(1);
  const [logsData, setLogsData] = useState<PaginatedResult<AuditLogDTO> | null>(null);

  const notify = (msg: string) => {
    setBanner(msg);
    setTimeout(() => setBanner(null), 3500);
  };

  const loadSuperData = useCallback(async () => {
    try {
      const [uRes, tRes, sRes, lRes] = await Promise.all([
        apiClient.listUsers({ page: 1, pageSize: 50 }),
        apiClient.listAllThemesSuperAdmin(),
        apiClient.getSystemSettings(),
        apiClient.getAuditLogs(logsPage, 25),
      ]);
      setUsersList(uRes.items);
      setAllThemes(tRes.items);
      setSysSettings(sRes.settings);
      setLogsData(lRes);
    } catch (err) {
      console.error(err);
    }
  }, [logsPage]);

  useEffect(() => {
    loadSuperData();
  }, [loadSuperData]);

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.createAccountBySuperAdmin({
        name: newName,
        email: newEmail,
        password: newPassword,
        role: newRole,
        gender: newGender,
      });
      setNewName('');
      setNewEmail('');
      setNewPassword('');
      notify(`حساب جدید با نقش «${newRole}» ایجاد شد ✨`);
      await loadSuperData();
    } catch (err: any) {
      alert(err?.message || 'خطا در ساخت حساب');
    }
  };

  const handlePermanentDelete = async (u: UserDTO) => {
    if (
      !window.confirm(
        `آیا از حذف کامل و دائمی کاربر «${u.name}» (${u.email}) و تمام پروژه‌هایش اطمینان دارید؟`
      )
    ) {
      return;
    }
    try {
      await apiClient.deleteUserPermanently(u.id);
      notify(`حساب «${u.email}» به طور کامل حذف شد.`);
      await loadSuperData();
    } catch (err: any) {
      alert(err?.message || 'خطا در حذف حساب');
    }
  };

  const handleToggleTheme = async (t: ThemePalette) => {
    try {
      const res = await apiClient.toggleThemeSuperAdmin(t.id, !t.isActive);
      setAllThemes(res.items);
      await refreshCatalog();
      notify(
        `تم «${t.nameFa}» ${!t.isActive ? 'فعال شد' : 'برای کاربران غیرفعال شد'}.`
      );
    } catch (err: any) {
      alert(err?.message || 'خطا در تغییر وضعیت تم');
    }
  };

  const handleSaveSystemSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sysSettings) return;
    try {
      const res = await apiClient.updateSystemSettings(sysSettings);
      setSysSettings(res.settings);
      await refreshCatalog();
      notify('تنظیمات کل سیستم با موفقیت ذخیره و اعمال شد 👑');
    } catch (err: any) {
      alert(err?.message || 'خطا در ذخیره تنظیمات');
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-7 space-y-6">
      {/* Super Admin Hero Header */}
      <div
        className="rounded-3xl p-6 sm:p-7 text-sand-50 shadow-lg flex flex-col lg:flex-row lg:items-center justify-between gap-4"
        style={{
          background: 'linear-gradient(135deg, #590907 0%, #380504 60%, #240302 100%)',
        }}
      >
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sand/20 border border-sand/30 text-sand text-xs font-extrabold mb-2">
            <Crown className="w-4 h-4" />
            <span>سطح دسترسی ۱۰۰٪ سوپر ادمین کل سیستم</span>
          </div>
          <h1 className="text-2xl font-black">مرکز فرماندهی و مدیریت ارشد سایت</h1>
          <p className="text-xs sm:text-sm text-sand-200/85 mt-1">
            مدیریت مدیران، ارتقای نقش‌ها، حذف دائمی، کنترل ۱۱ تم، تنظیمات هسته پلتفرم، خروجی CSV و
            لاگ‌های امنیتی
          </p>
        </div>

        <button
          type="button"
          onClick={() => apiClient.downloadUsersCsv()}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-sand text-burgundy text-xs sm:text-sm font-black shadow hover:bg-sand-200 transition self-start lg:self-center"
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span>خروجی CSV کامل کاربران سایت</span>
        </button>
      </div>

      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'accounts', label: 'مدیران، نقش‌ها و حذف دائمی', icon: <UserPlus className="w-4 h-4" /> },
          { id: 'themes', label: 'مدیریت ۱۱ تم سیستم', icon: <Palette className="w-4 h-4" /> },
          { id: 'settings', label: 'تنظیمات کل سایت', icon: <Settings className="w-4 h-4" /> },
          { id: 'logs', label: 'لاگ فعالیت‌ها (Audit Logs)', icon: <ScrollText className="w-4 h-4" /> },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as typeof tab)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-extrabold border transition ${
              tab === item.id
                ? 'bg-burgundy text-sand-50 border-burgundy shadow-sm'
                : 'bg-white text-burgundy-900 border-sand-300 hover:bg-sand-100'
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </div>

      {banner && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm font-bold">
          {banner}
        </div>
      )}

      {/* 1. ACCOUNTS & ROLE CONTROL */}
      {tab === 'accounts' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-sand-300 shadow-sm">
            <h3 className="font-extrabold text-base text-burgundy mb-4">
              ایجاد مستقیم حساب (کاربر / ادمین / سوپر ادمین)
            </h3>
            <form onSubmit={handleCreateAccount} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-sage-700 mb-1">نام کامل</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="مثلاً: علی محمدی"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-sand-50 border border-sage/40 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-sage-700 mb-1">ایمیل</label>
                <input
                  type="email"
                  required
                  dir="ltr"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="new-admin@delnameh.ir"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-sand-50 border border-sage/40 text-sm text-left"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-sage-700 mb-1">رمز عبور اولیه</label>
                <input
                  type="text"
                  required
                  minLength={6}
                  dir="ltr"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="حداقل ۶ کاراکتر"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-sand-50 border border-sage/40 text-sm text-left"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-sage-700 mb-1">نقش دسترسی</label>
                  <select
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as UserRole)}
                    className="w-full px-3 py-2.5 rounded-xl bg-sand-50 border border-sage/40 text-xs font-bold text-burgundy"
                  >
                    <option value="user">کاربر عادی</option>
                    <option value="admin">ادمین سایت</option>
                    <option value="super_admin">سوپر ادمین ۱۰۰٪</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-sage-700 mb-1">جنسیت</label>
                  <select
                    value={newGender}
                    onChange={(e) => setNewGender(e.target.value as Gender)}
                    className="w-full px-3 py-2.5 rounded-xl bg-sand-50 border border-sage/40 text-xs font-bold"
                  >
                    <option value="male">آقا</option>
                    <option value="female">خانم</option>
                    <option value="other">سایر</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-burgundy text-sand-50 text-xs font-extrabold shadow"
              >
                ثبت فوری حساب در سیستم
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 bg-white rounded-3xl p-6 border border-sand-300 shadow-sm">
            <h3 className="font-extrabold text-base text-burgundy mb-4">
              کنترل ۱۰۰٪ نقش‌ها و حذف دائمی حساب‌ها
            </h3>
            <div className="space-y-2.5 max-h-[460px] overflow-y-auto">
              {usersList.map((u) => {
                const isSelf = currentUser?.id === u.id;
                return (
                  <div
                    key={u.id}
                    className="p-3.5 rounded-2xl bg-sand-50 border border-sand-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="font-extrabold text-xs text-burgundy-900">
                        {u.name}{' '}
                        <span className="font-mono text-[11px] text-sage-600" dir="ltr">
                          ({u.email})
                        </span>
                      </div>
                      <div className="text-[11px] text-sage-600 mt-0.5">
                        وضعیت: {u.status === 'active' ? 'فعال' : 'مسدود'} • {u.projectsCount || 0}{' '}
                        پروژه
                      </div>
                    </div>

                    {!isSelf ? (
                      <div className="flex items-center gap-2">
                        <select
                          value={u.role}
                          onChange={async (e) => {
                            await apiClient.changeUserRole(u.id, e.target.value as UserRole);
                            notify(`نقش ${u.name} بروزرسانی شد.`);
                            await loadSuperData();
                          }}
                          className="px-2.5 py-1.5 rounded-xl bg-white border border-sage/40 text-xs font-bold text-burgundy"
                        >
                          <option value="user">کاربر عادی</option>
                          <option value="admin">ادمین سایت</option>
                          <option value="super_admin">سوپر ادمین ۱۰۰٪</option>
                        </select>

                        <button
                          type="button"
                          onClick={() => handlePermanentDelete(u)}
                          className="p-2 rounded-xl bg-burgundy-50 text-burgundy hover:bg-burgundy-100"
                          title="حذف کامل حساب"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <span className="text-[11px] px-3 py-1 rounded-full bg-burgundy text-sand-50 font-bold">
                        حساب سوپر ادمین شما
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 2. GLOBAL 11 THEMES CONTROL */}
      {tab === 'themes' && (
        <div className="bg-white rounded-3xl p-6 border border-sand-300 shadow-sm">
          <h3 className="font-extrabold text-base text-burgundy mb-1">
            مدیریت تم‌های در دسترس کاربران ({allThemes.length} تم)
          </h3>
          <p className="text-xs text-sage-600 mb-5">
            هر تمی که فعال باشد در گالری استودیو برای کاربران نمایش داده می‌شود.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {allThemes.map((t) => (
              <div
                key={t.id}
                className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${
                  t.isActive
                    ? 'bg-sand-50/70 border-sand-300'
                    : 'bg-sage-50 border-sage/30 opacity-65'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{t.badgeEmoji}</span>
                  <div>
                    <div className="text-xs font-extrabold text-burgundy-900">{t.nameFa}</div>
                    <div className="flex items-center gap-1 mt-1" dir="ltr">
                      {t.previewSwatches.map((hex, idx) => (
                        <span
                          key={idx}
                          className="w-3.5 h-3.5 rounded-full border border-black/15"
                          style={{ background: hex }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleToggleTheme(t)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                    t.isActive
                      ? 'bg-emerald-600 text-white'
                      : 'bg-sage-300 text-burgundy-900'
                  }`}
                >
                  {t.isActive ? 'فعال ✓' : 'غیرفعال'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. SYSTEM SETTINGS */}
      {tab === 'settings' && sysSettings && (
        <div className="bg-white rounded-3xl p-6 border border-sand-300 shadow-sm max-w-2xl">
          <h3 className="font-extrabold text-base text-burgundy mb-4">
            تنظیمات هسته و ظرفیت پلتفرم
          </h3>
          <form onSubmit={handleSaveSystemSettings} className="space-y-4">
            <label className="flex items-center justify-between p-4 rounded-2xl bg-sand-50 border border-sand-200 cursor-pointer">
              <div>
                <div className="text-sm font-extrabold text-burgundy-900">
                  امکان ثبت‌نام کاربران جدید
                </div>
                <div className="text-xs text-sage-600">
                  در صورت غیرفعال بودن، فقط کاربران فعلی و حساب‌های ساخته‌شده توسط سوپر ادمین وارد
                  می‌شوند.
                </div>
              </div>
              <input
                type="checkbox"
                checked={sysSettings.allowRegistration}
                onChange={(e) =>
                  setSysSettings({ ...sysSettings, allowRegistration: e.target.checked })
                }
                className="w-5 h-5 accent-burgundy"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-sage-700 mb-1">
                  حداکثر پروژه ذخیره‌شده به ازای هر کاربر
                </label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={sysSettings.maxProjectsPerUser}
                  onChange={(e) =>
                    setSysSettings({
                      ...sysSettings,
                      maxProjectsPerUser: Number(e.target.value),
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-sand-50 border border-sage/40 text-sm font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-sage-700 mb-1">
                  حداکثر تعداد سوالات در هر دعوت‌نامه
                </label>
                <input
                  type="number"
                  min={1}
                  max={25}
                  value={sysSettings.maxQuestionsPerProject}
                  onChange={(e) =>
                    setSysSettings({
                      ...sysSettings,
                      maxQuestionsPerProject: Number(e.target.value),
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-sand-50 border border-sage/40 text-sm font-bold"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-sage-700 mb-1">
                پیام اطلاع‌رسانی بالای سایت (خالی بگذارید تا نمایش داده نشود)
              </label>
              <input
                type="text"
                value={sysSettings.platformAnnouncement}
                onChange={(e) =>
                  setSysSettings({
                    ...sysSettings,
                    platformAnnouncement: e.target.value,
                  })
                }
                placeholder="مثلاً: تم‌های جدید بهاری به استودیو اضافه شدند! 🌸"
                className="w-full px-3.5 py-2.5 rounded-xl bg-sand-50 border border-sage/40 text-sm"
              />
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-burgundy text-sand-50 text-xs font-extrabold shadow"
            >
              <Check className="w-4 h-4" />
              <span>ذخیره تنظیمات کل سیستم</span>
            </button>
          </form>
        </div>
      )}

      {/* 4. SYSTEM AUDIT LOGS */}
      {tab === 'logs' && (
        <div className="bg-white rounded-3xl border border-sand-300 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-sand-200 flex items-center justify-between">
            <h3 className="font-extrabold text-base text-burgundy">
              لاگ کامل رخدادها و فعالیت‌های مدیریتی سیستم
            </h3>
            <span className="text-xs text-sage-600 font-bold">
              مجموع ثبت‌شده: {logsData?.total || 0} رخداد
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-sand-100 text-burgundy font-extrabold">
                <tr>
                  <th className="py-3 px-4">زمان (UTC)</th>
                  <th className="py-3 px-4">انجام‌دهنده</th>
                  <th className="py-3 px-4">عملیات</th>
                  <th className="py-3 px-4">جزئیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand-100">
                {(logsData?.items || []).map((log) => (
                  <tr key={log.id} className="hover:bg-sand-50/60">
                    <td className="py-3 px-4 font-mono text-sage-600" dir="ltr">
                      {log.createdAt}
                    </td>
                    <td className="py-3 px-4 font-bold text-burgundy-900">
                      {log.actorName}{' '}
                      <span className="text-[10px] px-2 py-0.5 rounded bg-sand-200 text-burgundy">
                        {log.actorRole}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-burgundy font-bold">
                      {log.action}
                    </td>
                    <td className="py-3 px-4 text-sage-700">{log.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {logsData && logsData.totalPages > 1 && (
            <div className="p-4 bg-sand-50 border-t border-sand-200 flex justify-between items-center text-xs">
              <span>
                صفحه {logsData.page} از {logsData.totalPages}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={logsPage <= 1}
                  onClick={() => setLogsPage((p) => p - 1)}
                  className="px-3 py-1 rounded-lg bg-white border border-sage/40 font-bold disabled:opacity-40"
                >
                  قبلی
                </button>
                <button
                  type="button"
                  disabled={logsPage >= logsData.totalPages}
                  onClick={() => setLogsPage((p) => p + 1)}
                  className="px-3 py-1 rounded-lg bg-white border border-sage/40 font-bold disabled:opacity-40"
                >
                  بعدی
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
