import React, { useCallback, useEffect, useState } from 'react';
import {
  Heart,
  FolderHeart,
  Users,
  Crown,
  LogOut,
  UserCog,
  X,
  Bell,
  Send,
  Mail,
  CheckCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../api/client';
import type { Gender, NotificationDTO } from '../../shared/types/domain';

export type ActiveTab = 'studio' | 'projects' | 'admin' | 'super_admin';

function formatNotifTime(value: string): string {
  const iso = value.includes('T') ? value : value.replace(' ', 'T') + 'Z';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return value;
  try {
    return new Intl.DateTimeFormat('fa-IR', {
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(d);
  } catch {
    return d.toLocaleString();
  }
}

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
  const [editTelegramChatId, setEditTelegramChatId] = useState('');
  const [editNotifyEmail, setEditNotifyEmail] = useState(true);

  // Notifications
  const [notifications, setNotifications] = useState<NotificationDTO[]>([]);
  const [unread, setUnread] = useState(0);
  const [channels, setChannels] = useState<{ email: boolean; telegram: boolean }>({
    email: false,
    telegram: false,
  });
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifLoading, setNotifLoading] = useState(false);

  const loadNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const res = await apiClient.getNotifications();
      setNotifications(res.items);
      setUnread(res.unread);
      if (res.channels) setChannels(res.channels);
    } catch {
      // silent polling failure
    }
  }, [user?.id]);

  useEffect(() => {
    if (!user) {
      setNotifications([]);
      setUnread(0);
      return;
    }
    loadNotifications();
    const timer = setInterval(loadNotifications, 30000);
    const onFocus = () => loadNotifications();
    window.addEventListener('focus', onFocus);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, [user?.id, loadNotifications]);

  if (!user) return null;

  const isAdminOrSuper = user.role === 'admin' || user.role === 'super_admin';
  const isSuper = user.role === 'super_admin';

  const roleBadge =
    user.role === 'super_admin'
      ? { label: 'مدیر ارشد', cls: 'bg-sand text-burgundy font-extrabold' }
      : user.role === 'admin'
      ? { label: 'ادمین', cls: 'bg-sand-200 text-burgundy font-bold' }
      : { label: 'کاربر', cls: 'bg-sage-200/80 text-burgundy-900 font-semibold' };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    try {
      const res = await apiClient.updateProfile({
        name: editName,
        gender: editGender,
        telegramChatId: editTelegramChatId.trim(),
        notifyEmail: editNotifyEmail,
      });
      updateUserLocal(res.user);
      if (currPass && newPass) {
        await apiClient.changePassword(currPass, newPass);
        setCurrPass('');
        setNewPass('');
      }
      setMsg({ type: 'ok', text: 'اطلاعات حساب ذخیره شد.' });
    } catch (err: any) {
      setMsg({ type: 'err', text: err?.message || 'خطا در ذخیره پروفایل' });
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await apiClient.markNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnread(0);
    } catch {
      // ignore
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
                <Heart className="w-5 h-5 fill-burgundy" />
              </div>
              <div className="hidden sm:block text-right">
                <div className="font-black text-base tracking-tight text-sand-50 leading-none">
                  LetsDate
                </div>
                <div className="text-[11px] text-sand-200/80 mt-0.5">
                  دعوت‌نامه‌های عاشقانه تعاملی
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
              <Heart className="w-4 h-4" />
              <span>ساخت دعوت‌نامه</span>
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
              <span>دعوت‌نامه‌های من</span>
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
                <span>مدیریت کاربران</span>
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
                <span>مدیریت کل</span>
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
              <span>+ دعوت‌نامه جدید</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setNotifOpen(true);
                setNotifLoading(true);
                loadNotifications().finally(() => setNotifLoading(false));
              }}
              className="relative p-2 rounded-xl bg-white/10 hover:bg-white/20 text-sand-100 transition"
              title="اعلان‌ها"
              aria-label="اعلان‌ها"
            >
              <Bell className="w-4 h-4" />
              {unread > 0 && (
                <span className="absolute -top-1.5 -left-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-sand text-burgundy text-[10px] font-black flex items-center justify-center shadow">
                  {unread > 9 ? '۹+' : unread}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setEditName(user.name);
                setEditGender(user.gender || 'male');
                setEditTelegramChatId(user.telegramChatId || '');
                setEditNotifyEmail(user.notifyEmail !== false);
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

      {/* Notifications Modal */}
      {notifOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-sand-50 border border-sand-300 rounded-3xl w-full max-w-md max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="p-5 bg-burgundy text-sand-50 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bell className="w-5 h-5" />
                <div>
                  <h3 className="font-extrabold text-base">اعلان‌ها</h3>
                  <p className="text-[11px] text-sand-200/80">
                    {unread > 0 ? `${unread} اعلان خوانده‌نشده` : 'همه اعلان‌ها خوانده شده‌اند'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setNotifOpen(false)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 transition"
                title="بستن"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-2.5 flex-1">
              {notifLoading && notifications.length === 0 ? (
                <div className="p-8 text-center text-xs font-bold text-sage-600">
                  در حال دریافت اعلان‌ها...
                </div>
              ) : notifications.length === 0 ? (
                <div className="p-8 text-center">
                  <Bell className="w-9 h-9 text-burgundy/50 mx-auto mb-2" />
                  <div className="text-sm font-bold text-burgundy mb-1">هنوز اعلانی نداری</div>
                  <p className="text-[11px] text-sage-600 leading-relaxed">
                    وقتی طرف مقابلت از لینک اشتراک‌گذاری «بله» بزند یا زمان قرارت نزدیک شود،
                    اعلانش اینجا می‌آید.
                  </p>
                </div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`p-3.5 rounded-2xl border ${
                      n.isRead
                        ? 'bg-white border-sand-200'
                        : 'bg-white border-burgundy/30 shadow-sm'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <span className="w-8 h-8 rounded-xl bg-sand-100 flex items-center justify-center shrink-0">
                        {n.type === 'reminder' ? (
                          <Send className="w-4 h-4 text-burgundy" />
                        ) : (
                          <Heart className="w-4 h-4 text-burgundy" />
                        )}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="text-xs font-extrabold text-burgundy-900">
                            {n.title}
                          </div>
                          {!n.isRead && (
                            <span className="w-2 h-2 rounded-full bg-burgundy shrink-0 mt-1" />
                          )}
                        </div>
                        {n.body && (
                          <p className="text-[11px] text-sage-700 leading-relaxed mt-1 whitespace-pre-line break-words">
                            {n.body}
                          </p>
                        )}
                        <div className="text-[10px] text-sage-500 mt-1.5">
                          {formatNotifTime(n.createdAt)}
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {notifications.length > 0 && (
              <div className="p-4 border-t border-sand-200 bg-sand-50 flex items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={unread === 0}
                  onClick={handleMarkAllRead}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-burgundy text-sand-50 hover:bg-burgundy-600 text-xs font-bold transition disabled:opacity-40"
                >
                  <CheckCheck className="w-4 h-4" />
                  <span>خواندن همه</span>
                </button>
                <span className="text-[10px] text-sage-600 flex items-center gap-1">
                  <Mail className="w-3 h-3" />
                  اعلان‌های درون‌سایتی همیشه فعال‌اند
                </span>
              </div>
            )}
          </div>
        </div>
      )}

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

              <div className="pt-3 border-t border-sage/25 space-y-2.5">
                <div className="text-xs font-bold text-burgundy flex items-center gap-1.5">
                  <Bell className="w-3.5 h-3.5" />
                  <span>اعلان‌ها</span>
                </div>
                <label className="flex items-start gap-2 text-xs text-burgundy-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editNotifyEmail}
                    onChange={(e) => setEditNotifyEmail(e.target.checked)}
                    className="mt-0.5 accent-burgundy"
                  />
                  <span className="leading-relaxed">
                    دریافت اعلان پاسخ‌ها به ایمیل{' '}
                    <span dir="ltr" className="font-mono text-[11px]">
                      {user.email}
                    </span>
                    {!channels.email && (
                      <span className="block text-[10px] text-sage-600 mt-0.5">
                        ارسال ایمیل نیاز به تنظیم SMTP روی سرور دارد؛ اعلان درون‌سایتی همیشه فعال
                        است.
                      </span>
                    )}
                  </span>
                </label>
                <div>
                  <label className="block text-[11px] font-bold text-burgundy-800 mb-1">
                    Chat ID تلگرام (اختیاری)
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={editTelegramChatId}
                    onChange={(e) => setEditTelegramChatId(e.target.value)}
                    placeholder="مثلاً: 123456789"
                    className="w-full px-3 py-2 rounded-xl bg-white border border-sage/40 text-xs text-left"
                  />
                  <p className="text-[10px] text-sage-600 mt-1 leading-relaxed">
                    آیدی عددی‌ات را از ربات <span dir="ltr">@userinfobot</span> در تلگرام بگیر.
                    {!channels.telegram && ' ارسال تلگرام نیاز به تنظیم ربات روی سرور دارد.'}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-sage/25">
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
