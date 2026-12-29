import React, { useState } from 'react';
import {
  Heart,
  Sparkles,
  Mail,
  Lock,
  User as UserIcon,
  Eye,
  EyeOff,
  ArrowLeft,
  ImagePlus,
  Wand2,
  MessageSquareHeart,
  Check,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { Gender } from '../../shared/types/domain';

const STEPS = [
  {
    icon: <ImagePlus className="w-4 h-4" />,
    title: 'مشخصات و عکس‌ها',
    text: 'نام خودت و طرف مقابل را وارد کن؛ عکس‌ها اختیاری‌اند.',
  },
  {
    icon: <Wand2 className="w-4 h-4" />,
    title: 'تم و دکمه «نه»',
    text: 'ظاهر دعوت‌نامه را انتخاب کن و رفتار دکمه «نه» را تعیین کن.',
  },
  {
    icon: <MessageSquareHeart className="w-4 h-4" />,
    title: 'سؤال‌های بعد از «بله»',
    text: 'مکان، زمان و هر چیزی که دوست داری بپرسی را اضافه کن.',
  },
];

export const AuthView: React.FC = () => {
  const { login, register, settings } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [gender, setGender] = useState<Gender>('male');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email.trim(), password);
      } else {
        await register({ name: name.trim(), email: email.trim(), password, gender });
      }
    } catch (err: any) {
      setError(err?.message || 'خطایی رخ داد. دوباره تلاش کن.');
    } finally {
      setSubmitting(false);
    }
  };

  const switchMode = (next: 'login' | 'register') => {
    setMode(next);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-sand-50 text-burgundy-900 lg:grid lg:grid-cols-12">
      {/* Brand showcase (desktop) */}
      <aside
        className="hidden lg:flex lg:col-span-5 xl:col-span-5 relative overflow-hidden flex-col justify-between p-10 xl:p-14 text-sand-50"
        style={{
          background: 'radial-gradient(circle at 15% 15%, #7C1310 0%, #590907 52%, #360504 100%)',
        }}
      >
        <div
          className="absolute -top-24 -left-24 w-80 h-80 rounded-full opacity-20 blur-3xl pointer-events-none"
          style={{ background: '#E8D2B5' }}
        />
        <div
          className="absolute -bottom-24 -right-24 w-96 h-96 rounded-full opacity-15 blur-3xl pointer-events-none"
          style={{ background: '#A5A79B' }}
        />

        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-sand text-burgundy flex items-center justify-center shadow-lg">
              <Heart className="w-5 h-5 fill-burgundy" />
            </div>
            <div>
              <div className="text-xl font-black tracking-tight">LetsDate</div>
              <div className="text-[11px] text-sand-200/80">دعوت‌نامه‌های عاشقانه تعاملی</div>
            </div>
          </div>

          <h1 className="mt-12 text-3xl xl:text-4xl font-black leading-[1.35] text-sand-50">
            یه راه قشنگ برای گفتن
            <span className="text-sand"> «دوستت دارم»</span>
          </h1>
          <p className="mt-4 text-sm xl:text-base text-sand-200/90 leading-relaxed max-w-md">
            در چند دقیقه یک دعوت‌نامه خاص و تعاملی بساز؛ طرف مقابلت با یک کلیک جواب می‌دهد و
            بقیه‌ی ماجرا با یه لبخند شروع می‌شود.
          </p>

          <div className="mt-8 rounded-3xl bg-white/10 border border-sand/20 p-5 backdrop-blur-sm max-w-md">
            <div className="flex items-center gap-2 text-[11px] text-sand-200/80 mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              <span>یک سؤال خیلی خاص</span>
            </div>
            <div className="font-black text-lg text-sand-50 leading-snug">
              افتخار یک قرار عاشقانه رو به من می‌دی؟
            </div>
            <div className="flex items-center gap-2 mt-4">
              <span className="px-5 py-2 rounded-full bg-sand text-burgundy text-xs font-black shadow">
                بله 💖
              </span>
              <span className="px-4 py-2 rounded-full bg-white/10 text-sand-100/80 text-xs font-semibold">
                نه 🙈
              </span>
            </div>
          </div>

          <div className="mt-8 space-y-4 max-w-md">
            {STEPS.map((item, index) => (
              <div key={item.title} className="flex items-start gap-3.5">
                <div className="mt-0.5 w-8 h-8 rounded-xl bg-white/10 border border-sand/20 flex items-center justify-center text-sand shrink-0">
                  {item.icon}
                </div>
                <div>
                  <div className="text-sm font-bold text-sand-50">
                    {index + 1}. {item.title}
                  </div>
                  <div className="text-xs text-sand-200/80 leading-relaxed mt-0.5">{item.text}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between text-xs text-sand-200/70 pt-6 mt-8 border-t border-sand/15">
          <span>LetsDate © {new Date().getFullYear()}</span>
          <span className="flex items-center gap-1.5">
            ساخته‌شده برای لحظه‌های خاص
            <Heart className="w-3.5 h-3.5 fill-sand/70 text-sand/70" />
          </span>
        </div>
      </aside>

      {/* Auth form */}
      <main className="lg:col-span-7 xl:col-span-7 flex items-center justify-center p-5 sm:p-8 lg:p-12">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-3 mb-7">
            <div className="w-11 h-11 rounded-2xl bg-burgundy text-sand-50 flex items-center justify-center shadow-md">
              <Heart className="w-5 h-5 fill-sand-50" />
            </div>
            <div>
              <div className="text-xl font-black text-burgundy">LetsDate</div>
              <div className="text-[11px] text-sage-600">دعوت‌نامه‌های عاشقانه تعاملی</div>
            </div>
          </div>

          <div className="flex p-1.5 rounded-2xl bg-sand-200/70 border border-sage/30 mb-5">
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all ${
                mode === 'register'
                  ? 'bg-burgundy text-sand-50 shadow-md'
                  : 'text-burgundy-800 hover:bg-sand/50'
              }`}
            >
              ثبت‌نام
            </button>
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all ${
                mode === 'login'
                  ? 'bg-burgundy text-sand-50 shadow-md'
                  : 'text-burgundy-800 hover:bg-sand/50'
              }`}
            >
              ورود
            </button>
          </div>

          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-xl border border-sand-300">
            <h2 className="text-2xl font-extrabold text-burgundy mb-1.5">
              {mode === 'register' ? 'به LetsDate خوش آمدی 💖' : 'خوش برگشتی 👋'}
            </h2>
            <p className="text-sm text-sage-600 mb-6 leading-relaxed">
              {mode === 'register'
                ? 'چند ثانیه وقت می‌گیرد؛ بعد از ثبت‌نام مستقیم می‌روی سراغ ساخت اولین دعوت‌نامه‌ات.'
                : 'ایمیل و رمز عبورت را وارد کن تا به دعوت‌نامه‌هایت برگردی.'}
            </p>

            {error && (
              <div className="mb-5 p-3.5 rounded-2xl bg-burgundy-50 border border-burgundy/25 text-burgundy text-sm font-semibold">
                {error}
              </div>
            )}

            {mode === 'register' && !settings.allowRegistration ? (
              <div className="p-4 rounded-2xl bg-sand-100 border border-sage/40 text-sm text-burgundy-800 leading-relaxed">
                ثبت‌نام جدید فعلاً غیرفعال است. اگر حساب داری از تب «ورود» وارد شو.
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === 'register' && (
                  <>
                    <div>
                      <label className="block text-xs font-bold text-burgundy-800 mb-1.5">
                        نام و نام خانوادگی
                      </label>
                      <div className="relative">
                        <UserIcon className="w-4 h-4 text-sage-600 absolute right-3.5 top-3.5" />
                        <input
                          type="text"
                          required
                          autoComplete="name"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="مثلاً: سارا محمدی"
                          className="w-full pr-10 pl-4 py-3 rounded-xl bg-sand-50 border border-sage/40 focus:border-burgundy focus:ring-2 focus:ring-burgundy/10 focus:bg-white outline-none text-sm transition"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-burgundy-800 mb-1.5">
                        جنسیت
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {(
                          [
                            { id: 'male', label: 'آقا' },
                            { id: 'female', label: 'خانم' },
                            { id: 'other', label: 'سایر' },
                          ] as const
                        ).map((g) => (
                          <button
                            key={g.id}
                            type="button"
                            onClick={() => setGender(g.id)}
                            className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition ${
                              gender === g.id
                                ? 'bg-burgundy text-sand-50 border-burgundy shadow-sm'
                                : 'bg-sand-50 text-burgundy-900 border-sage/40 hover:bg-sand-100'
                            }`}
                          >
                            {g.label}
                          </button>
                        ))}
                      </div>
                      <p className="text-[11px] text-sage-600 mt-1.5">
                        برای اینکه متن دعوت‌نامه مناسب‌تر نوشته شود؛ بعداً هم می‌توانی تغییرش دهی.
                      </p>
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-xs font-bold text-burgundy-800 mb-1.5">
                    ایمیل
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-sage-600 absolute right-3.5 top-3.5" />
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      dir="ltr"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full pr-10 pl-4 py-3 rounded-xl bg-sand-50 border border-sage/40 focus:border-burgundy focus:ring-2 focus:ring-burgundy/10 focus:bg-white outline-none text-sm text-left transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-burgundy-800 mb-1.5">
                    رمز عبور
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-sage-600 absolute right-3.5 top-3.5" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      dir="ltr"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="حداقل ۶ کاراکتر"
                      className="w-full pr-10 pl-11 py-3 rounded-xl bg-sand-50 border border-sage/40 focus:border-burgundy focus:ring-2 focus:ring-burgundy/10 focus:bg-white outline-none text-sm text-left transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'پنهان کردن رمز عبور' : 'نمایش رمز عبور'}
                      title={showPassword ? 'پنهان کردن رمز عبور' : 'نمایش رمز عبور'}
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-sage-600 hover:bg-sand-100 hover:text-burgundy transition"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 px-6 rounded-xl bg-burgundy hover:bg-burgundy-600 text-sand-50 font-bold text-sm shadow-lg shadow-burgundy/20 transition flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  <span>
                    {submitting
                      ? 'لطفاً صبر کن...'
                      : mode === 'register'
                      ? 'ساخت حساب و شروع'
                      : 'ورود به LetsDate'}
                  </span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
              </form>
            )}
          </div>

          <div className="mt-5 flex items-center justify-center gap-2 text-[11px] text-sage-600">
            <Check className="w-3.5 h-3.5 text-burgundy" />
            <span>اطلاعات حسابت فقط برای ورود و مدیریت دعوت‌نامه‌ها استفاده می‌شود.</span>
          </div>
        </div>
      </main>
    </div>
  );
};
