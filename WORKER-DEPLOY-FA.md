# راه‌اندازی زمان‌بند اعلان A.U.R.A روی Cloudflare

این Worker جدا از سایت Pages اجرا می‌شود و هر دقیقه زمان‌بندی را بررسی می‌کند و برای تحمل تأخیر اجرای Cron، یادآوری سررسیدشده را تا ۹ دقیقه پس از زمان تعیین‌شده قابل ارسال نگه می‌دارد. ثبت تحویل در Firestore از ارسال تکراری جلوگیری می‌کند.

## ۱) ساخت Worker
- در Cloudflare وارد Workers & Pages شوید.
- Create application → Create Worker را انتخاب کنید.
- نام Worker را `aura-notification-scheduler` بگذارید.
- محتوای فایل `notification-worker.js` را در ویرایشگر Worker قرار دهید و Deploy کنید.

## ۲) تنظیم متغیرها و Secretها
در Settings → Variables and Secrets این موارد را اضافه کنید:
- Variable: `FIREBASE_PROJECT_ID` = شناسه پروژه Firebase خودتان.
- Secret: `FIREBASE_SERVICE_ACCOUNT_JSON` = کل محتوای JSON حساب سرویس Firebase Admin.

هرگز فایل Service Account یا کلید خصوصی آن را در GitHub عمومی، سایت Pages یا چت قرار ندهید.

## ۳) فعال‌کردن زمان‌بند
در Settings → Triggers → Cron Triggers مقدار `* * * * *` را اضافه کنید (هر یک دقیقه).

## ۴) بررسی اولیه
مسیر `/health` را در آدرس Worker باز کنید؛ باید JSON با `status: online` و `cron: every minute` نمایش دهد.
این فقط سلامت Worker را تأیید می‌کند؛ ارسال واقعی اعلان باید با یک دستگاه دارای مجوز Push و زمان یادآوری نزدیک آزمایش شود.

## ۵) نکات عملیاتی
- Worker برای خواندن Firestore و ارسال FCM از Service Account استفاده می‌کند.
- این Worker مستقل از Firebase Rules کار می‌کند؛ دسترسی آن از Service Account می‌آید.
- پس از انتشار، در Logs خروجی شمارنده‌های `users`, `devices`, `sent`, `skippedDevices`, `duplicates`, `errors` را بررسی کنید.
- اگر `skippedDevices` افزایش داشت، بررسی کنید برنامه جدید روی دستگاه اجرا شده و فیلدهای `timezone` و `language` در سند `users/{uid}/devices/{deviceId}` ذخیره شده باشند.
