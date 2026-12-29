import React, { useState } from 'react';
import {
  Palette,
  FolderHeart,
  Users,
  Crown,
  LogOut,
  UserCog,
  Sparkles,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../api/client';
import type { Gender } from '../../shared/types/domain';

export type ActiveTab = 'studio' | 'projects' | 'admin' | 'super_admin';

interface NavbarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onNewInvitation: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onSelectTab,
  onNewInvitation,
}) => {
  const { user, logout, settings, updateUserLocal } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);
  const [editName, setEditName] = useState(user?.name || '');
  const [editGender, setEditGender] = useState<Gender>(user?.gender || 'male');
  const [currPass, setCurrPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  if (!user) return null;

  const isAdminOrSuper = user.role === 'admin' || user.role === 'super_admin';
  const isSuper = user.role === 'super_admin';

  const roleBadge =
    user.role === 'super_admin'
      ? { label: 'سوپر ادمین ۱۰۰٪', cls: 'bg-sand text-burgundy font-extrabold' }
      : user.role === 'admin'
      ? { label: 'ادمین سایت', cls: 'bg-sand-200 text-burgundy font-bold' }
      : { label: 'کاربر', cls: 'bg-sage-200/80 text-burgundy-900 font-semibold' };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    try {
      const res = await apiClient.updateProfile({ name: editName, gender: editGender });
      updateUserLocal(res.user);
      if (currPass && newPass) {
        await apiClient.changePassword(currPass, newPass);
        setCurrPass('');
        setNewPass('');
      }
      setMsg({ type: 'ok', text: 'اطلاعات حساب با موفقیت ذخیره شد ✨' });
    } catch (err: any) {
      setMsg({ type: 'err', text: err?.message || 'خطا در ذخیره پروفایل' });
    }
  };

  return (
    <>
      {settings.platformAnnouncement && (
        <div className="bg-sand-300 text-burgundy-900 text-xs font-bold text-center py-2 px-4 border-b border-sage/30">
          📣 {settings.platformAnnouncement}
        </div>
      )}

      <header className="sticky top-0 z-40 bg-burgundy text-sand-50 shadow-md border-b border-burgundy-800">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onSelectTab('studio')}
              className="flex items-center gap-2.5 text-right group"
            >
              <div className="w-9 h-9 rounded-xl bg-sand flex items-center justify-center text-burgundy shadow-sm group-hover:scale-105 transition">
                <Sparkles className="w-5 h-5" />
              </div>
              <div className="hidden sm:block">
                <div className="font-black text-base tracking-tight text-sand-50 leading-none">
                  استودیو دِل‌نامه
                </div>
                <div className="text-[11px] text-sand-200/80 mt-0.5">
                  طراحی دعوت‌نامه تعاملی HTML
                </div>
              </div>
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="flex items-center gap-1 sm:gap-2 overflow-x-auto py-1">
            <button
              type="button"
              onClick={() => onSelectTab('studio')}
              className={`flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition ${
                activeTab === 'studio'
                  ? 'bg-sand text-burgundy shadow-sm'
                  : 'text-sand-100/85 hover:bg-white/10'
              }`}
            >
              <Palette className="w-4 h-4" />
              <span>استودیو طراحی</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectTab('projects')}
              className={`flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition ${
                activeTab === 'projects'
                  ? 'bg-sand text-burgundy shadow-sm'
                  : 'text-sand-100/85 hover:bg-white/10'
              }`}
            >
              <FolderHeart className="w-4 h-4" />
              <span>پروژه‌های من</span>
            </button>

            {isAdminOrSuper && (
              <button
                type="button"
                onClick={() => onSelectTab('admin')}
                className={`flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition ${
                  activeTab === 'admin'
                    ? 'bg-sand text-burgundy shadow-sm'
                    : 'text-sand-100/85 hover:bg-white/10'
                }`}
              >
                <Users className="w-4 h-4" />
                <span>مدیریت کاربران (ادمین)</span>
              </button>
            )}

            {isSuper && (
              <button
                type="button"
                onClick={() => onSelectTab('super_admin')}
                className={`flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition ${
                  activeTab === 'super_admin'
                    ? 'bg-sand text-burgundy shadow-sm'
                    : 'text-sand-100/85 hover:bg-white/10'
                }`}
              >
                <Crown className="w-4 h-4 text-sand" />
                <span>سوپر ادمین ۱۰۰٪</span>
              </button>
            )}
          </nav>

          {/* Right User Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onNewInvitation}
              className="hidden xl:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-sand-100 text-xs font-semibold border border-sand/25 transition"
            >
              <span>+ پروژه خام جدید</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setEditName(user.name);
                setEditGender(user.gender || 'male');
                setMsg(null);
                setProfileOpen(true);
              }}
              className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-sand/20 transition"
              title="تنظیمات حساب کاربری"
            >
              <span className="text-xs font-bold text-sand-50 max-w-[110px] truncate hidden md:inline">
                {user.name}
              </span>
              <span className={`text-[10px] px-2 py-0.5 rounded-full ${roleBadge.cls}`}>
                {roleBadge.label}
              </span>
              <UserCog className="w-4 h-4 text-sand-200" />
            </button>

            <button
              type="button"
              onClick={logout}
              className="p-2 rounded-xl bg-white/10 hover:bg-red-900/60 text-sand-100 transition"
              title="خروج از حساب"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Profile Settings Modal */}
      {profileOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-sand-50 border border-sand-300 rounded-3xl w-full max-w-md p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-sage/30">
              <h3 className="font-extrabold text-lg text-burgundy">تنظیمات حساب کاربری</h3>
              <button
                type="button"
                onClick={() => setProfileOpen(false)}
                className="p-1.5 rounded-lg hover:bg-sand-200 text-burgundy"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {msg && (
              <div
                className={`mb-4 p-3 rounded-xl text-xs font-bold ${
                  msg.type === 'ok'
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-burgundy-50 text-burgundy border border-burgundy/20'
                }`}
              >
                {msg.text}
              </div>
            )}

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-burgundy-800 mb-1">ایمیل حساب</label>
                <input
                  type="text"
                  disabled
                  dir="ltr"
                  value={user.email}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-sand-200/60 text-sage-700 text-sm text-left"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-burgundy-800 mb-1">نام نمایشی</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-sage/40 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-burgundy-800 mb-1">جنسیت پیش‌فرض</label>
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
                      onClick={() => setEditGender(g.id)}
                      className={`py-2 rounded-xl text-xs font-bold border ${
                        editGender === g.id
                          ? 'bg-burgundy text-sand-50 border-burgundy'
                          : 'bg-white text-burgundy-900 border-sage/40'
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-sage/25">
                <div className="text-xs font-bold text-burgundy mb-2">
                  تغییر رمز عبور (اختیاری)
                </div>
                <div className="space-y-2">
                  <input
                    type="password"
                    dir="ltr"
                    placeholder="رمز عبور فعلی"
                    value={currPass}
                    onChange={(e) => setCurrPass(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-sage/40 text-sm text-left"
                  />
                  <input
                    type="password"
                    dir="ltr"
                    placeholder="رمز عبور جدید (حداقل ۶ کاراکتر)"
                    value={newPass}
                    onChange={(e) => setNewPass(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-white border border-sage/40 text-sm text-left"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setProfileOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-sand-200 text-burgundy text-xs font-bold"
                >
                  بستن
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-burgundy text-sand-50 text-xs font-bold shadow"
                >
                  ذخیره تغییرات
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
