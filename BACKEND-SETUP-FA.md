# راهنمای Firebase و اعلان‌های ابری A.U.R.A — v47

## ساختار Firestore
- فضای کاری حساب: `users/{uid}/loki/main`
- دستگاه‌ها و توکن‌های Push: `users/{uid}/devices/{deviceId}`
- claimهای تحویل اعلان: `users/{uid}/notificationDeliveries/{deliveryId}`

قواعد `firestore.rules` دسترسی کاربر را به اسناد UID خودش محدود می‌کنند. Cloudflare Worker از Service Account استفاده می‌کند و مستقل از Firestore Rules است.

## تنظیمات Firebase
1. روش Email/Password را در Firebase Authentication فعال کنید.
2. دامنه سایت A.U.R.A را در Authorized domains ثبت کنید.
3. Firestore را فعال کنید.
4. `firestore.rules` را بازبینی و در صورت نیاز با Firebase CLI منتشر کنید:
   `firebase deploy --only firestore:rules`
5. کلید VAPID داخل `app.js` باید با Web Push certificate همین پروژه هماهنگ باشد.

## تنظیم Cloudflare Worker
- نام Worker: `aura-notification-scheduler`
- فایل ورودی: `notification-worker.js`
- Cron: `* * * * *`
- Variable: `FIREBASE_PROJECT_ID = loki-2d9d9`
- Secret: `FIREBASE_SERVICE_ACCOUNT_JSON` شامل JSON حساب سرویس همان پروژه

راهنمای مرحله‌به‌مرحله در `WORKER-DEPLOY-FA.md` قرار دارد. فایل Service Account یا کلید خصوصی آن را در GitHub، فایل‌های سایت یا چت قرار ندهید.

## منطق اعلان
- پنجره پذیرش یادآوری سررسیدشده: ۹ دقیقه
- claim تحویل برای جلوگیری از ارسال هم‌زمان تکراری در Firestore ثبت می‌شود.
- claim باقی‌مانده در وضعیت `sending` پس از ۳ دقیقه قابل بازیابی مشروط به تطبیق `updateTime` است؛ این زمان از پنجره ۹ دقیقه‌ای کوتاه‌تر است تا امکان تلاش مجدد در همان پنجره وجود داشته باشد.
- منطقه زمانی معتبر خود دستگاه اولویت دارد؛ سپس timezone معتبر workspace؛ در غیر این صورت فقط اگر تمام timezoneهای معتبر دستگاه‌های هم‌حساب یکسان باشند، از آن‌ها fallback می‌شود. مقدار خالی یا نامعتبر هرگز timezone پیش‌فرض میزبان تلقی نمی‌شود.

## آزمون عملی پس از انتشار
- ثبت توکن دستگاه و فیلدهای `timezone`, `language`, `notificationsEnabled`
- اعلان foreground و background
- تسک با زمان نزدیک
- روتین روزانه، هفتگی، اول ماه و آخر ماه
- عدم ارسال یادآوری روتین تأییدشده در همان روز
- بررسی Logs برای `sent`, `duplicates`, `skippedDevices`, `errors`

## محدودیت
آزمون‌های محلی و CI تحویل واقعی Push، اجرای Cron در حساب Cloudflare، همگام‌سازی واقعی چنددستگاهی یا عملکرد روی Android/iOS را تأیید نمی‌کنند؛ این موارد فقط با انتشار و تست حساب عملیاتی قابل تأییدند.
