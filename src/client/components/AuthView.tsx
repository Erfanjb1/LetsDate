import React, { useState } from 'react';
import {
  Heart,
  Sparkles,
  ShieldCheck,
  Crown,
  User as UserIcon,
  Mail,
  Lock,
  CheckCircle2,
  ArrowLeft,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { Gender } from '../../shared/types/domain';

export const AuthView: React.FC = () => {
  const { login, register, settings } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [gender, setGender] = useState<Gender>('male');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register({ name, email, password, gender });
      }
    } catch (err: any) {
      setError(err?.message || 'خطایی رخ داد');
    } finally {
      setSubmitting(false);
    }
  };

  const quickLogin = async (demoEmail: string, demoPass: string) => {
    setError(null);
    setSubmitting(true);
    try {
      await login(demoEmail, demoPass);
    } catch (err: any) {
      setError(err?.message || 'خطا در ورود سریع');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-sand-50">
      {/* Right Visual Brand Showcase (RTL First Column) */}
      <div
        className="lg:w-5/12 xl:w-1/2 p-8 lg:p-14 flex flex-col justify-between text-sand-100 relative overflow-hidden"
        style={{
          background:
            'radial-gradient(circle at 15% 15%, #7C1310 0%, #590907 52%, #360504 100%)',
        }}
      >
        <div
          className="absolute -top-24 -left-24 w-80 h-80 rounded-full opacity-20 blur-3xl pointer-events-none"
          style={{ background: '#E8D2B5' }}
        />
        <div
          className="absolute -bottom-24 -right-24 w-96 h-96 rounded-full opacity-20 blur-3xl pointer-events-none"
          style={{ background: '#A5A79B' }}
        />

        <div className="relative z-10">
          <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-sand/15 border border-sand/30 text-sand-100 text-sm font-semibold mb-8">
            <Sparkles className="w-4 h-4 text-sand" />
            <span>استودیو طراحی دعوت‌نامه‌های تعاملی دِل‌نامه</span>
          </div>

          <h1 className="text-3xl lg:text-5xl font-black leading-tight text-sand-50 mb-5">
            ساخت دعوت‌نامه عاشقانه و خلاقانه در چند دقیقه ✨
          </h1>
          <p className="text-sand-200/90 text-base lg:text-lg leading-relaxed max-w-xl">
            نام و عکس انتخابی خودتان و طرف مقابل را وارد کنید، از بین{' '}
            <strong className="text-sand font-bold">۱۱ تم چشم‌نواز</strong> و{' '}
            <strong className="text-sand font-bold">۴ حالت فرار و شعبده دکمه «نه»</strong> انتخاب
            کنید، سوالات قرار بعد از «بله» را بچینید و خروجی را به صورت یک{' '}
            <strong className="text-sand font-bold">فایل HTML مستقل و تک‌فایلی</strong> تحویل
            بگیرید!
          </p>
        </div>

        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-3.5 my-8">
          <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-sm border border-sand/20">
            <div className="text-sand font-bold text-sm mb-1 flex items-center gap-2">
              <Heart className="w-4 h-4 fill-sand text-sand" />
              <span>تم اصلی نسیم + ۱۰ تم جدید</span>
            </div>
            <p className="text-xs text-sand-100/80 leading-relaxed">
              هر خروجی دقیقاً فقط با نام، عکس و گزینه‌های شخصی خود شما ساخته می‌شود.
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-sm border border-sand/20">
            <div className="text-sand font-bold text-sm mb-1 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-sand" />
              <span>نشست پایدار و معماری SOLID</span>
            </div>
            <p className="text-xs text-sand-100/80 leading-relaxed">
              مجهز به پایگاه‌داده SQLite بهینه و پنل مدیریت مقیاس‌پذیر برای بیش از ۱۰۰۰ کاربر.
            </p>
          </div>
        </div>

        {/* Brand Palette Strip */}
        <div className="relative z-10 flex items-center justify-between text-xs text-sand-200/75 pt-4 border-t border-sand/15">
          <span>معماری لایه‌بندی‌شده SOLID + SQLite WAL</span>
          <div className="flex items-center gap-2" dir="ltr">
            <span
              className="w-4 h-4 rounded-full border border-white/40"
              style={{ background: '#590907' }}
              title="#590907"
            />
            <span
              className="w-4 h-4 rounded-full border border-white/40"
              style={{ background: '#E8D2B5' }}
              title="#E8D2B5"
            />
            <span
              className="w-4 h-4 rounded-full border border-white/40"
              style={{ background: '#A5A79B' }}
              title="#A5A79B"
            />
          </div>
        </div>
      </div>

      {/* Left Form Column */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 lg:p-14 bg-sand-50">
        <div className="w-full max-w-md">
          {/* Mode Switcher */}
          <div className="flex p-1.5 rounded-2xl bg-sand-200/70 border border-sage/30 mb-7">
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all ${
                mode === 'register'
                  ? 'bg-burgundy text-sand-50 shadow-md'
                  : 'text-burgundy-800 hover:bg-sand/50'
              }`}
            >
              ثبت‌نام حساب جدید
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all ${
                mode === 'login'
                  ? 'bg-burgundy text-sand-50 shadow-md'
                  : 'text-burgundy-800 hover:bg-sand/50'
              }`}
            >
              ورود به حساب
            </button>
          </div>

          <div className="bg-white rounded-3xl p-7 sm:p-8 shadow-xl border border-sand-300/80">
            <h2 className="text-2xl font-extrabold text-burgundy mb-1.5">
              {mode === 'register' ? 'خوش آمدید! ثبت‌نام سریع' : 'ورود به حساب کاربری'}
            </h2>
            <p className="text-sm text-sage-600 mb-6">
              {mode === 'register'
                ? 'با وارد کردن نام، ایمیل و رمز عبور وارد استودیو شوید و همیشه در حسابتان بمانید.'
                : 'ایمیل و رمز عبور خود را وارد کنید؛ نشست شما به صورت پایدار حفظ می‌شود.'}
            </p>

            {error && (
              <div className="mb-5 p-3.5 rounded-2xl bg-burgundy-50 border border-burgundy/25 text-burgundy text-sm font-semibold">
                {error}
              </div>
            )}

            {mode === 'register' && !settings.allowRegistration ? (
              <div className="p-4 rounded-2xl bg-sand-100 border border-sage/40 text-sm text-burgundy-800">
                ثبت‌نام کاربران جدید موقتاً توسط سوپر ادمین غیرفعال شده است. می‌توانید از بخش ورود
                وارد شوید.
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === 'register' && (
                  <>
                    <div>
                      <label className="block text-xs font-bold text-burgundy-800 mb-1.5">
                        نام و نام خانوادگی شما
                      </label>
                      <div className="relative">
                        <UserIcon className="w-4 h-4 text-sage-600 absolute right-3.5 top-3.5" />
                        <input
                          type="text"
                          required
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="مثلاً: عرفان رضایی"
                          className="w-full pr-10 pl-4 py-3 rounded-xl bg-sand-50 border border-sage/40 focus:border-burgundy focus:bg-white outline-none text-sm transition"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-burgundy-800 mb-1.5">
                        جنسیت شما (قابل تغییر در استودیو)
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
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-xs font-bold text-burgundy-800 mb-1.5">
                    آدرس ایمیل
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-sage-600 absolute right-3.5 top-3.5" />
                    <input
                      type="email"
                      required
                      dir="ltr"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full pr-10 pl-4 py-3 rounded-xl bg-sand-50 border border-sage/40 focus:border-burgundy focus:bg-white outline-none text-sm text-left transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-burgundy-800 mb-1.5">
                    رمز عبور (حداقل ۶ کاراکتر)
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-sage-600 absolute right-3.5 top-3.5" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      dir="ltr"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pr-10 pl-4 py-3 rounded-xl bg-sand-50 border border-sage/40 focus:border-burgundy focus:bg-white outline-none text-sm text-left transition"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs text-sage-600 pt-1">
                  <CheckCircle2 className="w-4 h-4 text-burgundy shrink-0" />
                  <span>حفظ خودکار نشست فعال است (تا زمان خروج دستی داخل حساب می‌مانید)</span>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 px-6 rounded-xl bg-burgundy hover:bg-burgundy-600 text-sand-50 font-bold text-sm shadow-lg shadow-burgundy/20 transition flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  <span>
                    {submitting
                      ? 'در حال بررسی...'
                      : mode === 'register'
                      ? 'ثبت‌نام و ورود به استودیو'
                      : 'ورود به حساب کاربری'}
                  </span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
              </form>
            )}
          </div>

          {/* Demo Accounts Quick Switcher for Instant Testing */}
          <div className="mt-6 p-4 rounded-2xl bg-sand-200/65 border border-sage/35">
            <div className="text-xs font-extrabold text-burgundy mb-2.5 flex items-center justify-between">
              <span>ورود سریع تست نقش‌ها (با یک کلیک):</span>
              <span className="text-[11px] font-medium text-sage-700">SQLite Pre-seeded</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => quickLogin('superadmin@delnameh.ir', 'SuperAdmin@123')}
                className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-burgundy text-sand-50 hover:bg-burgundy-800 text-xs font-bold transition shadow-sm"
              >
                <Crown className="w-3.5 h-3.5 text-sand" />
                <span>سوپر ادمین ۱۰۰٪</span>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => quickLogin('admin@delnameh.ir', 'Admin@123')}
                className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-white text-burgundy border border-burgundy/25 hover:bg-sand-100 text-xs font-bold transition"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-burgundy" />
                <span>ادمین سایت</span>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => quickLogin('erfan@delnameh.ir', 'User@123')}
                className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-white text-burgundy-900 border border-sage/40 hover:bg-sand-100 text-xs font-bold transition"
              >
                <Heart className="w-3.5 h-3.5 text-burgundy" />
                <span>کاربر نمونه</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
