# راه‌اندازی زمان‌بند اعلان A.U.R.A روی Cloudflare

این Worker مستقل از Cloudflare Pages است و با Cron هر دقیقه تسک‌ها و روتین‌های سررسیدشده را از فضای کاری Firebase بررسی می‌کند.

## تنظیم Worker

- نام: `aura-notification-scheduler`
- فایل اصلی: `notification-worker.js`
- Cron Trigger: `* * * * *`

در Settings → Variables and Secrets:

- Variable: `FIREBASE_PROJECT_ID = loki-2d9d9`
- Secret: `FIREBASE_SERVICE_ACCOUNT_JSON` = محتوای کامل JSON حساب سرویس Firebase Admin همان پروژه

فایل JSON حساب سرویس و کلید خصوصی آن نباید در GitHub یا فایل‌های عمومی سایت قرار بگیرند.

## منطق زمان‌بندی و تحویل

- Worker هر دقیقه اجرا می‌شود.
- تسک‌ها یادآوری یک‌باره دارند؛ پنجره تشخیص موعد آن‌ها در منطق فعلی Worker محدود است.
- روتین‌ها از برنامه روزانه، هفتگی و ماهانه پیروی می‌کنند و Worker می‌تواند موعد روتین را تا ۳۰ دقیقه پس از زمان برنامه‌ریزی‌شده بازیابی کند.
- زمان‌بندی هفتگی از `weekdays` و برای داده‌های قدیمی از `weekday` پشتیبانی می‌کند.
- زمان‌بندی ماهانه بر اساس تقویم جلالی و حالت روز مشخص، اول ماه یا آخر ماه انجام می‌شود.
- claim اتمیک در Firestore از ارسال هم‌زمان تکراری جلوگیری می‌کند.
- claim با وضعیت `sending` پس از ۳ دقیقه و با شرط `updateTime` قابل بازیابی است.
- منطقه زمانی معتبر خود دستگاه اولویت دارد؛ سپس timezone معتبر workspace؛ در غیر این صورت فقط در صورت توافق timezoneهای معتبر دستگاه‌های هم‌حساب از fallback استفاده می‌شود.
- مقدار خالی یا نامعتبر timezone معتبر محسوب نمی‌شود.
- TTL فعلی پیام Web Push برابر ۶۰۰ ثانیه است. پذیرش پیام توسط FCM به معنی تحویل یا نمایش قطعی روی دستگاه نیست؛ پیام‌های تحویل‌نشده پس از پایان TTL منقضی می‌شوند.

## بررسی سلامت

مسیر `/health` باید JSON با `status: online` و `cron: every minute` نمایش دهد. این endpoint فقط در دسترس بودن Worker را بررسی می‌کند و اجرای موفق Cron یا تحویل FCM را تضمین نمی‌کند.

## بررسی لاگ‌ها

در Logs این شمارنده‌ها را بررسی کنید:

- `users`, `devices`, `enabledDevices`
- `tasksChecked`, `taskOccurrencesFound`
- `routinesChecked`, `routineOccurrencesFound`, `routineOccurrencesNotEligible`
- `sent`, `duplicates`, `errors`
- `skippedDevices`, `skippedMissingToken`, `skippedMissingTimezone`, `skippedInvalidTimezone`

برای تست عملی، یک تسک و روتین روزانه، هفتگی و ماهانه را روی دستگاه واقعی آزمایش کنید. اعلان را هم با برنامه باز و هم با برنامه بسته بررسی کنید.
