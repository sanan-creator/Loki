# راه‌اندازی زمان‌بند اعلان A.U.R.A روی Cloudflare

این Worker مستقل از Cloudflare Pages است و هر دقیقه تسک‌ها و روتین‌های سررسیدشده را بررسی می‌کند.

## تنظیم Worker
- نام: `aura-notification-scheduler`
- فایل اصلی: `notification-worker.js`
- Cron Trigger: `* * * * *`

در Settings → Variables and Secrets:
- Variable: `FIREBASE_PROJECT_ID` = `loki-2d9d9`
- Secret: `FIREBASE_SERVICE_ACCOUNT_JSON` = محتوای کامل JSON حساب سرویس Firebase Admin همان پروژه

فایل JSON حساب سرویس و کلید خصوصی آن نباید در GitHub یا فایل‌های عمومی سایت قرار بگیرند.

## منطق تحویل
- Worker هر دقیقه اجرا می‌شود.
- یادآوری تا ۹ دقیقه پس از زمان برنامه‌ریزی‌شده واجد شرایط ارسال است.
- claim اتمیک در Firestore از ارسال هم‌زمان تکراری جلوگیری می‌کند.
- claim با وضعیت `sending` پس از ۳ دقیقه و با شرط `updateTime` قابل بازیابی است؛ این بازه داخل پنجره ۹ دقیقه‌ای قرار دارد.
- پس از خطای ارسال، claim همان تلاش آزاد می‌شود. توکن‌هایی که FCM آن‌ها را `UNREGISTERED` اعلام کند غیرفعال می‌شوند.
- منطقه زمانی دستگاه، سپس workspace و در نهایت توافق یکتای timezone دستگاه‌های معتبر هم‌حساب مبنای زمان محلی است. مقدار خالی یا نامعتبر معتبر محسوب نمی‌شود.

## بررسی سلامت
مسیر `/health` باید JSON با `status: online` و `cron: every minute` نمایش دهد. این endpoint فقط در دسترس بودن Worker را بررسی می‌کند و تحویل FCM را تضمین نمی‌کند.

## پس از Deploy
از بخش Logs، شمارنده‌های `users`, `devices`, `enabledDevices`, `sent`, `duplicates`, `skippedDevices`, `timezoneFallbackDevices` و `errors` را بررسی کنید. سپس یک تسک و هر سه نوع روتین روزانه، هفتگی و ماهانه را روی دستگاه واقعی آزمایش کنید.
