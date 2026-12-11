# A.U.R.A — نسخه یکپارچه v52

A.U.R.A مخفف **Advanced Unified Routine Assistant** است؛ دستیار هوشمند و یکپارچه برای مدیریت برنامه‌های روزانه.

## محتویات
- `index.html`, `app.js`, `styles.css`: رابط و منطق برنامه
- `sw.js`: نصب‌پذیری PWA، کش و دریافت اعلان Push در پس‌زمینه
- `notification-worker.js`: زمان‌بند Cloudflare برای یادآوری تسک‌ها و روتین‌ها
- `wrangler.toml`: تنظیمات Worker و Cron هر دقیقه
- `firebase.json`, `firestore.rules`, `firestore.indexes.json`: تنظیمات Firebase و قواعد دسترسی
- `tests/aura-validation.test.cjs`: آزمون‌های رگرسیون محلی و CI

## قابلیت‌های کلیدی
- پنج تم Loki، Spider، Theme 1، Theme 2 و Theme 3 با حالت روشن و تاریک
- تسک‌ها با تاریخ شمسی، ساعت، گروه و اولویت
- روتین روزانه، هفتگی با انتخاب چند روز، و ماهانه با روز مشخص یا «اول هر ماه» و «آخر هر ماه»
- نمایش تاریخ شمسی و معادل میلادی
- ذخیره‌سازی محلی و همگام‌سازی حسابی Firebase
- یادآوری یک‌باره تسک‌ها و یادآوری تکرارشونده روتین‌ها با Cloudflare Worker و Firebase Cloud Messaging

## ساختار داده
- فضای کاری: `users/{uid}/loki/main`
- دستگاه‌ها و توکن‌های Push: `users/{uid}/devices/{deviceId}`
- claimهای جلوگیری از ارسال هم‌زمان تکراری: `users/{uid}/notificationDeliveries/{deliveryId}`

## رفتار یادآوری تسک‌ها\n- هر تسک حداکثر یک اعلان برای تاریخ و ساعت تعیین‌شده دارد؛ فیلدهای قدیمی مربوط به تکرار تسک نادیده گرفته می‌شوند.\n- روتین‌ها همچنان از برنامه روزانه، هفتگی و ماهانه استفاده می‌کنند.\n- زمان‌بند برای بازیابی کوتاه‌مدت پس از قطعی اتصال، وقوع یک‌باره را در بازه محدود بررسی می‌کند.\n\n## آزمون محلی
با Node.js 22 یا جدیدتر:

```bash
node --check app.js
node --check sw.js
node --check notification-worker.js
node --test tests/aura-validation.test.cjs
```

## محدودیت آزمون
آزمون‌های محلی، منطق و سازگاری کد را بررسی می‌کنند؛ اما جایگزین آزمون عملی Firebase، Cloudflare Cron، ارسال FCM و دریافت اعلان روی دستگاه واقعی نیستند. این بسته به‌تنهایی روی GitHub، Cloudflare Pages، Worker یا Firebase منتشر نمی‌شود.

## امنیت
Firebase Web config برای برنامه وب عمومی است؛ کلید خصوصی Service Account و فایل JSON حساب سرویس محرمانه‌اند و فقط باید به‌عنوان Secret در Cloudflare Worker نگهداری شوند. هرگز آن‌ها را در مخزن عمومی یا فایل سایت قرار ندهید.
