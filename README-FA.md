# A.U.R.A — بسته انتشار v38

این بسته شامل نسخه وب برنامه، Service Worker و فایل زمان‌بند اعلان Cloudflare است.

## اجزای اصلی
- `index.html`, `app.js`, `styles.css`: رابط و منطق برنامه
- `sw.js`: نصب‌پذیری PWA، کش و دریافت Push در پس‌زمینه
- `notification-worker.js`: زمان‌بند Cloudflare برای یادآوری تسک‌ها و روتین‌ها
- `wrangler.toml`: تنظیمات Worker و Cron هر دقیقه
- `firebase.json`, `firestore.rules`, `firestore.indexes.json`: پیکربندی Firebase و قواعد دسترسی

## تم‌ها
پنج تم قابل انتخاب وجود دارد: Loki، Spider، Theme 1، Theme 2 و Theme 3. هر تم حالت روشن و تاریک مستقل دارد. تم Pearl حذف شده و انتخاب‌های قدیمی Pearl به Arctic/Theme 3 منتقل می‌شوند.

## داده‌ها و حساب‌ها
- داده‌ها در فضای محلی نگهداری و پس از ورود با فضای ابری همان حساب همگام می‌شوند.
- فضای کاری حساب در `users/{uid}/loki/main` و اطلاعات دستگاه در `users/{uid}/devices/{deviceId}` قرار می‌گیرد.
- قواعد Firestore دسترسی هر حساب را به UID خودش محدود می‌کنند.
- قابلیت پشتیبان‌گیری، واردکردن یا خروجی‌گرفتن فایل در رابط برنامه وجود ندارد.

## انتشار سایت
محتویات پوشه `AURA-main` را در ریشه پروژه Cloudflare Pages قرار بده و با HTTPS منتشر کن. دامنه نهایی باید در Firebase Authentication → Authorized domains ثبت شده باشد. در صورت نیاز به انتشار Rules از Firebase CLI استفاده کن:
`firebase deploy --only firestore:rules`

## انتشار زمان‌بند اعلان
زمان‌بند Cloudflare Worker جدا از Pages اجرا می‌شود. راهنمای کامل در `WORKER-DEPLOY-FA.md` است. متغیر `FIREBASE_PROJECT_ID` و Secret با نام `FIREBASE_SERVICE_ACCOUNT_JSON` باید در تنظیمات Worker تعریف شوند. Secret حساب سرویس را در GitHub، فایل‌های سایت یا چت قرار نده.

## آزمون‌های استاتیک انجام‌شده برای v38
- بررسی نحوی `app.js`، `sw.js` و `notification-worker.js` با Node.js
- اعتبارسنجی JSON فایل‌های Manifest، Firebase و Firestore indexes
- بررسی سلامت ZIP و وجود فایل‌های اصلی
- بررسی وجود پنج تم و استایل Theme 3
- بررسی نبود handlerهای Import/Export پشتیبان در `app.js`

## مواردی که فقط پس از انتشار قابل تأییدند
ورود واقعی Firebase، جداسازی حساب‌ها در دو نشست مستقل، همگام‌سازی چنددستگاهی، دریافت Push روی دستگاه واقعی و اجرای Cron به Secretها و حساب‌های واقعی Firebase/Cloudflare وابسته‌اند؛ این آزمون‌های آنلاین از داخل این محیط اجرا نشده‌اند.
