# LetsDate 💖

ساخت دعوت‌نامه‌های عاشقانه و تعاملی؛ یک دعوت‌نامه خاص بساز، طرف مقابلت را غافلگیر کن و جوابش را بگیر.

LetsDate یک وب‌اپلیکیشن فول‌استک (React + Vite + Express + SQLite) است که به کاربران امکان می‌دهد دعوت‌نامه تعاملی با تم دلخواه بسازند و خروجی نهایی را به صورت یک فایل HTML مستقل دریافت کنند.

---

## ✨ امکانات

- **ساخت مرحله‌به‌مرحله دعوت‌نامه**: نام‌ها، عکس‌های اختیاری، انتخاب تم، انتخاب رفتار دکمه «نه» و سوال‌های بعد از «بله».
- **پیش‌نمایش زنده**: همه تغییرات همان لحظه در پیش‌نمایش موبایل و دسکتاپ دیده می‌شود.
- **ذخیره خودکار پیش‌نویس**: کار ناتمام با رفرش صفحه از بین نمی‌رود.
- **خروجی HTML مستقل**: فایل نهایی بدون نیاز به سرور و اینترنت اجرا می‌شود و می‌توانی آن را برای طرف مقابلت بفرستی.
- **حساب کاربری**: ذخیره، ویرایش و دریافت مجدد دعوت‌نامه‌ها.
- **پنل مدیریت**: مدیریت کاربران، دعوت‌نامه‌ها، سوال‌های آماده، تم‌ها، تنظیمات سایت و گزارش فعالیت‌ها.

---

## 🔐 حساب‌های نمونه

| نقش | ایمیل | رمز عبور |
|---|---|---|
| مدیر ارشد | `superadmin@letsdate.app` | `SuperAdmin@123` |
| ادمین | `admin@letsdate.app` | `Admin@123` |
| کاربر نمونه | `user@letsdate.app` | `User@123` |

> در نصب‌های قبلی، ایمیل حساب‌های نمونه به‌صورت خودکار به دامنه `letsdate.app` منتقل می‌شود.

---

## 🚀 اجرا روی سیستم شخصی

```bash
npm install
npm run build
npm run start
```

سپس در مرورگر: `http://localhost:3000`

برای توسعه هم‌زمان فرانت‌اند و بک‌اند:

```bash
npm run dev:server   # API روی پورت 3000
npm run dev:client   # Vite روی پورت 5173
```

### متغیرهای محیطی

فایل `.env.example` را به `.env` کپی کنید و در صورت نیاز مقادیر را تغییر دهید:

| متغیر | توضیح | پیش‌فرض |
|---|---|---|
| `PORT` | پورت سرور | `3000` |
| `APP_JWT_SECRET` | کلید امضای نشست (در پروداکشن حتماً عوض شود) | مقدار داخلی |
| `SQLITE_DB_PATH` | مسیر فایل دیتابیس | `data/studio.sqlite` |

---

## 🐳 اجرا با داکر

```bash
# ساخت و اجرا روی پورت 3000
docker compose up -d --build

# اگر پورت 3000 اشغال است (مثلاً روی پورت 3100)
# در فایل .env مقدار HOST_PORT=3100 را بگذارید یا:
$env:HOST_PORT='3100'; docker compose up -d --build

docker compose ps
docker compose logs -f app
docker compose down
```

- داده‌ها روی والیوم `letsdate_data` (مسیر `/app/data`) ذخیره می‌شوند و با ری‌استارت از بین نمی‌روند.
- سلامت سرویس: `GET /api/health`

### ایمیج‌های منتشرشده

ورک‌فلو `.github/workflows/docker-publish.yml` با هر push روی `main` ایمیج را می‌سازد و روی GHCR منتشر می‌کند:

```bash
# GHCR
docker pull ghcr.io/erfanjb1/letsdate:latest

# Docker Hub
docker pull erfanjb1/letsdate:latest

# اجرای مستقیم ایمیج
docker run -d --name letsdate -p 3000:3000 \
  -e APP_JWT_SECRET="یک-کلید-تصادفی-طولانی" \
  -v letsdate_data:/app/data \
  ghcr.io/erfanjb1/letsdate:latest
```

برای انتشار دستی روی Docker Hub (نیاز به `docker login`):

```bash
docker tag letsdate:latest <DOCKERHUB_USERNAME>/letsdate:latest
docker push <DOCKERHUB_USERNAME>/letsdate:latest
```

---

## ▲ استقرار روی Vercel

- `vercel.json`: بیلد فرانت‌اند در `public_app`، مسیر `/api/*` به تابع سرورلس و fallback مسیرهای SPA.
- `src/server/vercel.ts`: ورودی سرورلس که با اسکریپت `scripts/build-vercel-api.mjs` در `api/index.js` باندل می‌شود.
- `src/server/app.ts`: اپ Express مشترک بین سرور Node و Vercel.

```bash
vercel --prod --yes
```

> روی Vercel فایل‌سیستم توابع سرورلس فقط در `/tmp` قابل نوشتن است و بین ری‌استارت‌ها ماندگار نیست؛ بنابراین نسخه Vercel برای نمایش و دمو مناسب است. برای استفاده واقعی و ماندگار از نسخه داکر استفاده کنید.

---

## 📁 ساختار پروژه

```
src/server/app.ts            ساخت اپ Express (مشترک بین Node و Vercel)
src/server/main.ts           سرور Node (listen روی PORT)
src/server/vercel.ts         ورودی سرورلس Vercel
src/server/domain/           موجودیت‌ها، خطاها و اینترفیس‌ها
src/server/infrastructure/   دیتابیس SQLite، ریپازیتوری‌ها و امنیت
src/server/services/         منطق کسب‌وکار
src/server/presentation/     روت‌ها، میدل‌ورها و کانتینر وابستگی‌ها
src/shared/                  تایپ‌ها، تم‌ها، سوال‌های آماده و موتور خروجی HTML
src/client/                  رابط کاربری React + Vite + Tailwind
scripts/build-vercel-api.mjs باندل ورودی Vercel با esbuild
Dockerfile / docker-compose.yml / vercel.json
```
