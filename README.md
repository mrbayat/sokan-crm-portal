# سامانه سُکان (`sokan-front`)

> بخش کاربری (Frontend) **سامانه یکپارچه مدیریت قراردادها و اعتبارات (سکان)** — معاونت آماد و پشتیبانی نداجا  
> پیاده‌سازی‌شده بر پایه **React 19 + TypeScript + Vite 8 + Ant Design 6 + Tailwind CSS v4 + TanStack Query v5 + React Router v7**.

---

## ۱. بخش‌ها و معماری پروژه (`src/`)

پروژه با معماری **Feature-Based** (ماژولار بر پایه دامنه کسب‌وکار) طراحی شده است تا هر بخش مالکیت، اسکیما، لایه API و تست‌های مستقل خود را داشته باشد:

```text
src/
├── app/                   # هسته برنامه: تنظیمات محیط (env.ts)، i18n، تم (Light/Dark)، روتر و AppShell
├── features/
│   ├── auth/              # ورود به سامانه، نقش‌های ۶گانه، گارد مسیر و تصویر امضای فرد
│   ├── cartable/          # کارتابل اقدام با ۴ کارت KPI فیلترشونده و جدول پیگیری پرونده‌ها
│   ├── need-requests/     # دامنه ثبت درخواست نیاز (ویزارد ۴ مرحله‌ای، میز تصمیم ۹ گامه، کشوی سوابق و چاپ A4)
│   ├── need-database/     # پایگاه اطلاعاتی و جستجوی نیازهای ثبت‌شده
│   └── documents/         # مرکز اسناد پرونده‌ها و دریافت مستقیم پیوست‌ها
├── shared/                # کلاینت مرکزی API (httpClient)، نگاشت خطاهای RFC 9457، NumericInput فارسی، JalaliDatePicker، لایه‌ها
├── locales/               # فایل‌های ترجمه دوزبانه (fa.json و en.json)
└── test/                  # زیرساخت تست (Vitest + RTL) و سرور/ورکر ماک MSW
```

### قابلیت‌های کلیدی زیرسیستم اول (ثبت درخواست نیاز)

- **کارتابل و ردیابی (`cartable`):** فیلتر فوری روی ۴ وضعیت («نیازمند اقدام من»، «برگشتی / عبور از مهلت»، «در جریان سایر رده‌ها»، «تکمیل‌شده / بایگانی») و کپی کد رهگیری با الگوی `{PURCHASE}-{SUPPLIER}-{YY}-{DOMAIN}-{SEQ6}`.
- **ویزارد ۴ مرحله‌ای ثبت نیاز (`need-requests`):**
  1. شناسنامه و ضرورت (تقویم جلالی با بازخورد فاصله صرفاً بر اساس **ماه** / `زیر یک ماه` + کمبوباکس `AutoComplete` با تایپ آزاد برای محل دقیق بهره‌برداری).
  2. ریز اقلام و برآورد هیبریدی به **ریال** (محاسبه خودکار از اقلام یا ورود دستی + تبدیل آنی عدد به حروف فارسی + پشتیبانی از تایپ ارقام فارسی/عربی در `NumericInput`).
  3. مدارک اولیه اختیاری (درگ‌ودراپ، دسته‌بندی ۵گانه، دانلود مستقیم).
  4. مرور نهایی، پیش‌نمایش شماره درخواست و **امضای الکترونیکی با تصویر امضای فرد** (بدون نیاز به رمز دوم/توکن).
- **میز تصمیم‌گیری ۹ گامه:** استپر افقی ۹ مرحله‌ای، کنترل تفکیک وظایف (`SoD`)، کشوی سوابق هر گام، و پیش‌نمایش **چاپ رسمی A4**.

---

## ۲. راه‌اندازی و اجرا در محیط توسعه

```bash
# نصب وابستگی‌ها
npm ci

# اجرای سرور توسعه (به‌صورت پیش‌فرض روی http://localhost:5173)
npm run dev
```

### ماک سرور (MSW) و کاربران آزمایشی

در حالت توسعه (`npm run dev`)، سرویس **MSW (Mock Service Worker)** به‌صورت خودکار فعال است و پاسخ‌های `/api/v1/*` را شبیه‌سازی می‌کند.  
برای اتصال مستقیم به بک‌اند واقعی (پروکسی `/api` به `http://localhost:8080`) کافی است متغیر زیر را تنظیم کنید:

```bash
VITE_ENABLE_MOCKS=false npm run dev
```

در صفحه ورود، باکس **«انتخاب سریع کاربر سازمانی (محیط آزمایشی)»** برای تست تمام ۶ نقش گردش کار (با گذرواژه مشترک `Sokan@1405`) تعبیه شده است:

| نقش در گردش کار                            | نام کاربری     | کد پرسنلی |
| :----------------------------------------- | :------------- | :-------- |
| یگان متقاضی (ثبت‌کننده نیاز و تکمیل مدارک) | `req.karimi`   | `101001`  |
| معاونت عملیات نداجا                        | `ops.rezaei`   | `102001`  |
| معاونت طرح و برنامه و بودجه                | `plan.naderi`  | `103001`  |
| فرماندهی آماد و پشتیبانی                   | `cmd.mahmoudi` | `104001`  |
| سازمان تحقیقات و جهاد خودکفایی             | `rnd.sharifi`  | `105001`  |
| معاونت آماد و پشتیبانی نداجا               | `sup.farhadi`  | `106001`  |

---

## ۳. دستورات کنترل کیفیت و تست

```bash
npm run typecheck      # بررسی تایپ‌های TypeScript
npm run lint           # بررسی قوانین ESLint و مرزهای ماژولی
npm run format:check   # بررسی قالب‌بندی Prettier
npm run l10n:check     # کنترل سلامت و دوزبانه‌بودن کلیدهای fa.json / en.json
npm test               # اجرای تست‌های Vitest + React Testing Library + MSW
npm run build          # بیلد نهایی نسخه تولید (dist/)
```

---

## ۴. استقرار (CI/CD)

استقرار مثل `sokan-crm-core` با GitLab CI است و با هر push به برنچ **`stage`** اجرا می‌شود (runnerهای با تگ `matfa-software-project`). برخلاف core مرحلهٔ check ندارد: تست‌ها، lint و typecheck در pipeline اجرا نمی‌شوند و آن‌ها را پیش از push به `stage` به‌صورت محلی اجرا کنید. فقط `npm run build` داخل ساخت image (که `tsc -b` را هم اجرا می‌کند) با خطا استقرار را متوقف می‌کند. فایل‌ها در پوشهٔ `devops/` هستند:

| فایل                                      | کار                                                                                                                                                                                     |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `devops/.gitlab-ci.yml`                   | متغیرها و مراحل pipeline                                                                                                                                                                |
| `devops/pipes-stage/startup.pipeline.yml` | خواندن متغیرهای CI و ساخت `docker.env` و `server.env`                                                                                                                                   |
| `devops/pipes-stage/deploy.pipeline.yml`  | ساخت و push تصویر `<registry>/docker-images/software-project/sokan-crm/portal/stage:<pipeline id>`، کپی `docker-compose.yml` به `/opt/sokan-crm/portal` با SSH و `docker compose up -d` |
| `devops/dockerfiles/Dockerfile.stage`     | build با Node و سرو کردن `dist/` با nginx                                                                                                                                               |
| `devops/dockerfiles/nginx.conf`           | تنظیمات nginx داخل تصویر                                                                                                                                                                |
| `devops/docker-compose.yml`               | container `sokan-crm-portal` روی پورت **8090** و شبکهٔ `shared_network`                                                                                                                  |

**راه‌اندازی یک‌باره در GitLab:**

- **Settings → CI/CD → General pipelines → CI/CD configuration file** = `devops/.gitlab-ci.yml`
- متغیرهای `PRIVATE_DOCKER_REGISTRY` و `GENERAL_PROJECT_SERVER` را مثل پروژهٔ `sokan-crm-core` تعریف کنید.
- تصویر `NGINX_IMAGE` در `devops/.gitlab-ci.yml` (`registry.hamdocker.ir/matfa/docker-images/nginx:1.29-alpine`) باید در registry موجود باشد؛ اگر نام یا نسخهٔ دیگری دارد، همان‌جا عوض کنید.

**تنظیمات build:** Vite مقدارهای `VITE_*` را هنگام build داخل bundle می‌گذارد، پس برای stage در `Dockerfile.stage` ثابت شده‌اند: `VITE_API_BASE_URL=/api/v1` و `VITE_ENABLE_MOCKS=false` (داده‌های آزمایشی خاموش، API واقعی). فایل‌های `.env*` وارد تصویر نمی‌شوند و روی سرور هم `.env` لازم نیست.

**اتصال به API:** nginx داخل container صفحات را می‌دهد و هر درخواست `/api/...` را بدون تغییر مسیر روی `shared_network` به container `sokan-crm-core:3000` می‌فرستد. پورتال و API از یک دامنه دیده می‌شوند، پس CORS لازم نیست و کوکی‌های ورود (`SameSite=Strict`) کار می‌کنند. اگر container بک‌اند دوباره ساخته شود (IP تازه)، nginx نام آن را دوباره پیدا می‌کند؛ اگر بک‌اند بالا نباشد، `/api` خطای `502` می‌دهد و خود پورتال بالا می‌ماند.

**nginx:**

- مسیرهای برنامه (مثل `/login`) `index.html` را می‌گیرند؛ فایلی که وجود ندارد (مسیری با پسوند) `404` است.
- `assets/` با نام hash‌دار یک سال cache می‌شود؛ `index.html`، `sw.js` و `manifest.webmanifest` با `no-cache` تا هر deploy همان لحظه دیده شود.
- حداکثر حجم درخواست `75m` (بک‌اند تا 70 MiB فایل می‌پذیرد).

دامنهٔ پورتال را در ابرآروان به پورت `8090` سرور وصل کنید و برای مسیر `/api/*` قانون **Bypass cache** بگذارید.

---

## ۵. مستندات مرجع

- سند قرارداد داده‌ها و قوانین نسخه `v2.0`: [`docs/code_artifact (9).md`](<docs/code_artifact%20(9).md>)
- پیش‌نمایش مرجع رابط کاربری: [`docs/code_artifact (5).html`](<docs/code_artifact%20(5).html>)
