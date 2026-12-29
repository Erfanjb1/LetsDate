# استودیو دِل‌نامه (Delnameh Interactive Invitation Studio) ✨

پلتفرم وب فول‌استک برای طراحی و تولید **دعوت‌نامه‌های عاشقانه و تعاملی به صورت فایل HTML مستقل و تک‌فایلی** با پایگاه‌داده **SQLite (حالت WAL)**، نشست کاربری پایدار، سیستم مدیریت کاربران، پنل ادمین و پنل سوپر ادمین ۱۰۰٪ بر پایه اصول مهندسی **SOLID**.

---

## 🎨 پالت رنگی اختصاصی پلتفرم
- **زرشکی سلطنتی (`#590907`)**: رنگ اصلی برند، نوار ناوبری، دکمه‌های کلیدی و تاکیدها
- **شامپاینی گرم (`#E8D2B5`)**: کارت‌ها، سطوح ثانویه و هایلایت‌های گرم و دعوت‌کننده
- **خاکی زیتونی (`#A5A79B`)**: خطوط تفکیک، متادیتا، برچسب‌های مکمل و تعادل بصری

---

## 🔐 اطلاعات ورود آماده (جهت تست فوری نقش‌ها)

در صفحه ورود دکمه‌های **«ورود سریع با یک کلیک»** نیز قرار داده شده‌اند:

| نقش کاربری | ایمیل | رمز عبور | سطح دسترسی |
|---|---|---|---|
| **سوپر ادمین (۱۰۰٪)** | `superadmin@delnameh.ir` | `SuperAdmin@123` | کنترل کامل مدیران، تغییر نقش‌ها، حذف دائمی، مدیریت ۱۱ تم، تنظیمات کل سیستم، خروجی CSV و لاگ‌های امنیتی |
| **ادمین سایت** | `admin@delnameh.ir` | `Admin@123` | مدیریت کاربران عادی (جستجو، فیلتر، مسدودسازی، تغییر رمز)، مشاهده پروژه‌ها و مدیریت بانک سوالات آماده |
| **کاربر نمونه** | `erfan@delnameh.ir` | `User@123` | ساخت دعوت‌نامه، پیش‌نمایش زنده، ذخیره پروژه‌ها و دانلود خروجی HTML مستقل |

---

## 🏛️ معماری نرم‌افزار و رعایت اصول SOLID (مناسب توسعه و ۱۰۰۰+ کاربر)

1. **Single Responsibility (SRP)**:
   - تفکیک کامل لایه‌ها در `src/server/`:
     - `domain/`: موجودیت‌ها، خطاهای دامنه و اینترفیس‌های خالص بدون وابستگی به فریم‌ورک
     - `infrastructure/`: اتصال بهینه SQLite WAL، ایندکس‌های دیتابیس، ریپازیتوری‌ها و رمزنگاری `scrypt` + `HMAC-SHA256`
     - `services/`: منطق کسب‌وکار مستقل (`AuthService`, `InvitationProjectService`, `CatalogService`, `AdminManagementService`)
     - `presentation/`: کنترلرها، میدل‌ورهای احراز هویت/نقش و تزریق وابستگی (`container.ts`)
2. **Open/Closed Principle (OCP)**:
   - موتور تولید فایل HTML (`src/shared/generator/`) و رجیستری تم‌ها (`themeRegistry.ts`) با **الگوی Strategy** طراحی شده‌اند؛ برای افزودن تم دوازدهم یا مکانیک پنجم دکمه «نه» نیازی به تغییر کدهای هسته نیست.
3. **Liskov Substitution (LSP)** و **Interface Segregation (ISP)**:
   - جداسازی اینترفیس‌های خواندن و نوشتن (`IUserReader`, `IUserWriter`, `IProjectRepository`, `IHtmlExporter`) به شکلی که در آینده حتی جایگزینی SQLite با PostgreSQL بدون تغییر یک خط در لایه `services/` انجام‌پذیر است.
4. **Dependency Inversion (DIP)**:
   - تمام سرویس‌های سطح بالا فقط به اینترفیس‌های دامنه وابسته‌اند و پیاده‌سازی‌ها در `src/server/presentation/container.ts` تزریق می‌شوند.

---

## ✨ امکانات کلیدی استودیو و خروجی HTML

- **ورود پایدار (Persistent Session)**: ترکیب کوکی یک‌ساله `HttpOnly` و توکن پایدار مرورگر تا کاربر هرگز ناخواسته از حسابش خارج نشود.
- **گام ۱ (جنسیت، نام‌ها و عکس انتخابی)**: انتخاب جنسیت، زبان قالب (فارسی راست‌چین یا انگلیسی چپ‌چین)، نام دعوت‌کننده و طرف مقابل، و آپلود کاملاً اختیاری عکس‌ها (فشرده‌سازی هوشمند و جاسازی Base64 آفلاین در HTML).
- **گام ۲ (۱۱ تم اختصاصی)**: شامل تم کلاسیک اصلی شما (**نسیم رویایی**) + **تم زرشکی و شامپاینی برند** + ۹ تم متنوع دیگر.
- **گام ۳ (۴ حالت خلاقانه دکمه «نه»)**:
  1. **بزرگ‌شونده کلاسیک**: کوچک و لرزان شدن «نه» و بزرگ شدن «بله» با هر کلیک
  2. **فرار هوشمند از موس**: فرار نرم دکمه «نه» به محض نزدیک شدن موس یا لمس (غیرقابل کلیک!)
  3. **شعبده چرخش سه‌بعدی و همزادهای «بله»**: ساخت دکمه‌های کوچک «بله 💖» در صفحه و تبدیل نهایی خود دکمه «نه» به «بله صددرصد! 😍»
  4. **لولای شکسته و چتر نجات 🪂**: جابه‌جایی اولیه دکمه‌ها، شل شدن پیچ دکمه «نه» و پرواز به پایین صفحه با چتر نجات!
- **گام ۴ (صفحات مرحله‌به‌مرحله بعد از «بله»)**: انتخاب از بانک سوالات آماده (مکان قرار، زمان، خوراکی، موزیک، سورپرایز و...) یا افزودن ۴ تا ۱۰ سوال کاملاً شخصی + ثبت تمام پاسخ‌ها روی **بلیت رسمی قرار عاشقانه** در پایان!

---

## 🚀 دستورات اجرا و توسعه

```bash
# نصب وابستگی‌ها
npm install

# بیلد نسخه پروداکشن فرانت‌اند و بررسی تایپ‌اسکریپت سرور
npm run build

# اجرای سرور بک‌اند و فرانت‌اند یکپارچه روی پورت 3000 (پس از بیلد)
npm run start
```

### متغیرهای محیطی

فایل `.env.example` را به `.env` کپی کنید و مقادیر را تنظیم کنید:

| متغیر | توضیح | پیش‌فرض |
|---|---|---|
| `PORT` | پورت سرور | `3000` |
| `APP_JWT_SECRET` | کلید امضای توکن نشست (در پروداکشن حتماً عوض شود) | مقدار داخلی |
| `SQLITE_DB_PATH` | مسیر فایل دیتابیس SQLite | `data/studio.sqlite` (روی Vercel: `/tmp/delnameh-studio/studio.sqlite`) |

---

## 🐳 اجرا با داکر (کاملاً ماندگار)

تصویر چندمرحله‌ای (`Dockerfile`) شامل بیلد فرانت‌اند، کامپایل نیتیو `better-sqlite3`، اجرای بدون کاربر root و `HEALTHCHECK` است. دیتابیس روی والیوم `delnameh_data` ذخیره می‌شود و با recreate کانتینر از بین نمی‌رود.

```bash
# ساخت و اجرا با Docker Compose (پورت 3000)
docker compose up -d --build

# مشاهده وضعیت و لاگ‌ها
docker compose ps
docker compose logs -f app

# توقف
docker compose down
```

یا بدون Compose:

```bash
docker build -t delnameh-invitation-studio:latest .
docker run -d --name delnameh-studio -p 3000:3000 \
  -e APP_JWT_SECRET="یک-کلید-تصادفی-طولانی" \
  -v delnameh_data:/app/data \
  delnameh-invitation-studio:latest
```

سپس در مرورگر: `http://localhost:3000` (سلامت سرویس: `http://localhost:3000/api/health`).

> اگر می‌خواهید دیتابیس فعلی `data/studio.sqlite` را داخل داکر داشته باشید، می‌توانید به‌جای والیوم نام‌دار، پوشه `data` را bind mount کنید:
> `docker run ... -v "$(pwd)/data:/app/data" ...`

### انتشار ایمیج روی GHCR (GitHub Container Registry)

ورک‌فلو `.github/workflows/docker-publish.yml` با هر push روی `main` (و تگ‌های `v*`) یا اجرای دستی، ایمیج را بیلد و به‌صورت عمومی روی GHCR منتشر می‌کند:

- **ایمیج عمومی:** `ghcr.io/erfanjb1/delnameh-invitation-studio:latest`
- **تگ‌ها:** `latest`، `main`، `sha-<commit>`، و برای تگ‌های نسخه `vX.Y.Z` تگ‌های `X.Y.Z` و `X.Y`

```bash
# اجرای مستقیم ایمیج منتشرشده (بدون نیاز به بیلد محلی)
docker run -d --name delnameh-studio -p 3000:3000 \
  -e APP_JWT_SECRET="یک-کلید-تصادفی-طولانی" \
  -v delnameh_data:/app/data \
  ghcr.io/erfanjb1/delnameh-invitation-studio:latest
```

### انتشار دستی روی Docker Hub (اختیاری)

اگر خواستید همین ایمیج را روی Docker Hub هم داشته باشید (نیاز به حساب Docker Hub و `docker login`):

```bash
docker login
docker tag delnameh-invitation-studio:latest <DOCKERHUB_USERNAME>/delnameh-invitation-studio:latest
docker push <DOCKERHUB_USERNAME>/delnameh-invitation-studio:latest
```

---

## ▲ استقرار روی Vercel (حالت دمو)

پروژه برای اجرا روی Vercel آماده است:

- `vercel.json`: بیلد فرانت‌اند در `public_app`، مسیر `/api/*` به تابع سرورلس `api/index.js` و fallback مسیرهای SPA به `index.html`.
- `src/server/vercel.ts`: همان اپ Express را بدون گوش‌دادن به پورت اجرا می‌کند (`src/server/app.ts` بین سرور Node و تابع Vercel مشترک است). اسکریپت `scripts/build-vercel-api.mjs` هنگام بیلد، این فایل و کدهای سرور را با esbuild در `api/index.js` باندل می‌کند (فایل تولیدی در گیت ignore می‌شود و توسط `npm run build:vercel` ساخته می‌شود).
- روی Vercel دیتابیس SQLite به‌صورت خودکار در `/tmp/delnameh-studio/studio.sqlite` ساخته و seed می‌شود.

```bash
# استقرار در محیط Production (نیاز به ورود با vercel login)
vercel --prod --yes
```

⚠️ **نکته مهم درباره Vercel:** فایل‌سیستم توابع سرورلس Vercel فقط در `/tmp` قابل نوشتن است و بین نمونه‌ها/ری‌استارت‌ها ماندگار نیست. بنابراین نسخه Vercel برای **دمو و نمایش کامل امکانات** مناسب است؛ کاربران یا پروژه‌هایی که ثبت می‌شوند ممکن است پس از Cold Start یا توزیع درخواست بین چند نمونه، ریست شوند. برای استفاده واقعی و ماندگار، از نسخه **داکر** (یا یک دیتابیس ابری مانند PostgreSQL/Neon با مهاجرت لایه ریپازیتوری) استفاده کنید. متغیر `APP_JWT_SECRET` را در تنظیمات پروژه Vercel تنظیم کنید.

---

## 📁 ساختار کلی پروژه

```
scripts/build-vercel-api.mjs باندل‌کننده ورودی سرورلس با esbuild -> api/index.js
src/server/vercel.ts         ورودی سرورلس Vercel (Express app)
src/server/app.ts            ساخت اپ Express (مشترک بین Node و Vercel)
src/server/main.ts           سرور Node (listen روی PORT)
src/server/domain/           موجودیت‌ها، خطاها و اینترفیس‌ها
src/server/infrastructure/   SQLite، ریپازیتوری‌ها، امنیت و Seeder
src/server/services/         منطق کسب‌وکار (Auth, Projects, Catalog, Admin)
src/server/presentation/     کنترلرها، میدل‌ورها، کانتینر DI
src/shared/                  تایپ‌ها، تم‌ها، پریست‌ها و موتور خروجی HTML
src/client/                  رابط کاربری React + Vite + Tailwind
Dockerfile / docker-compose.yml
vercel.json
```
