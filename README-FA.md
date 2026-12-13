# A.U.R.A — نسخه یکپارچه v53

A.U.R.A مخفف **Advanced Unified Routine Assistant** است؛ دستیار هوشمند و یکپارچه برای مدیریت برنامه‌های روزانه.

## اجزای پروژه

- `index.html`, `app.js`, `styles.css`: رابط کاربری و منطق اصلی برنامه
- `sw.js`: نصب‌پذیری PWA، کش و دریافت اعلان‌های Push در پس‌زمینه
- `notification-worker.js`: زمان‌بند Cloudflare برای بررسی و ارسال یادآوری‌ها
- `wrangler.toml`: تنظیمات Worker و اجرای Cron هر دقیقه
- `firebase.json`, `firestore.rules`, `firestore.indexes.json`: پیکربندی و قواعد دسترسی Firebase
- `.github/workflows/aura-notification-validation.yml`: گردش‌کار فعال اعتبارسنجی
- `aura-validation.test.cjs`: آزمون‌های رگرسیون

## قابلیت‌های اصلی

- پنج تم Loki، Spider، Theme 1، Theme 2 و Theme 3؛ هرکدام با حالت روشن و تاریک
- تسک‌ها با تاریخ شمسی، ساعت، دسته‌بندی و اولویت
- روتین روزانه، هفتگی با انتخاب چند روز، و ماهانه با روز مشخص، اول ماه یا آخر ماه
- نمایش تقویم شمسی و معادل میلادی
- رابط فارسی و انگلیسی با جهت نوشتار متناسب
- ذخیره‌سازی محلی و همگام‌سازی فضای کاری با Firebase
- یادآوری یک‌باره تسک‌ها و یادآوری زمان‌بندی‌شده روتین‌ها از طریق Cloudflare Worker و Firebase Cloud Messaging
- نصب‌پذیری به‌صورت PWA

## ساختار داده Firebase

- فضای کاری: `users/{uid}/loki/main`
- دستگاه‌ها و توکن‌های Push: `users/{uid}/devices/{deviceId}`
- نشانگرهای جلوگیری از ارسال هم‌زمان تکراری: `users/{uid}/notificationDeliveries/{deliveryId}`

## زمان‌بندی اعلان‌ها

- تسک‌ها: یادآوری یک‌باره با پنجره محدود تشخیص موعد.
- روتین‌ها: روزانه، هفتگی و ماهانه؛ Worker می‌تواند موعد ازدست‌رفته را تا ۳۰ دقیقه بازیابی کند.
- ارسال FCM به معنی تحویل قطعی یا نمایش اعلان روی دستگاه نیست؛ وضعیت شبکه، سیستم‌عامل، مجوز اعلان و اجرای Service Worker نیز مؤثرند.
- اعلان آفلاین محلی در برنامه وجود ندارد؛ زمان‌بندی ابری و Push به اتصال شبکه وابسته‌اند.

## اجرای آزمون‌ها

با Node.js 22 یا جدیدتر، از ریشه مخزن:

```bash
node --check app.js
node --check sw.js
node --check notification-worker.js
node --test aura-validation.test.cjs
```

GitHub Actions همین بررسی‌های نحوی، آزمون‌های رگرسیون و هماهنگی نسخه دارایی‌های v53 را هنگام Push یا Pull Request روی `main` اجرا می‌کند.

## راه‌اندازی سرویس‌ها

- تنظیمات Firebase و قواعد Firestore: `BACKEND-SETUP-FA.md`
- راه‌اندازی Cloudflare Worker: `WORKER-DEPLOY-FA.md`

کلید خصوصی Service Account و فایل JSON حساب سرویس محرمانه‌اند و باید فقط در Secretهای Cloudflare نگهداری شوند؛ آن‌ها را در مخزن یا فایل‌های عمومی سایت قرار ندهید.

## محدودیت اعتبارسنجی

موفقیت CI صحت نحوی و آزمون‌شدن منطق مشخص‌شده را نشان می‌دهد، اما به‌تنهایی تحویل واقعی FCM، اجرای Cron در حساب عملیاتی، انتشار Cloudflare Pages، مجوزهای مرورگر یا عملکرد همه دستگاه‌ها را اثبات نمی‌کند. این موارد باید در محیط عملیاتی و روی دستگاه واقعی آزمایش شوند.
