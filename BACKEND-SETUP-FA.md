# راهنمای Firebase — A.U.R.A v38

## ساختار فعلی
- فضای کاری حساب: `users/{uid}/loki/main`
- دستگاه‌ها و توکن‌های Push: `users/{uid}/devices/{deviceId}`
- سوابق جلوگیری از اعلان تکراری: `users/{uid}/notificationDeliveries/{deliveryId}`

## تنظیمات Firebase
1. در Authentication، روش Email/Password را فعال کن.
2. دامنه انتشار A.U.R.A را در Authorized domains ثبت کن.
3. Firestore Database را فعال کن.
4. قواعد `firestore.rules` را بررسی و از ریشه پروژه منتشر کن: `firebase deploy --only firestore:rules`.
5. مقدار VAPID در `app.js` باید با Web Push certificate همین پروژه هماهنگ باشد.

## زمان‌بند اعلان
زمان‌بند در Cloudflare Worker جداگانه اجرا می‌شود. راه‌اندازی آن در `WORKER-DEPLOY-FA.md` توضیح داده شده است. برای ارسال واقعی، Secret حساب سرویس Firebase Admin فقط باید در تنظیمات Secretهای Cloudflare قرار گیرد.

## تست‌های لازم بعد از انتشار
- ورود، خروج، ورود مجدد و بازیابی رمز
- ساخت حساب آزمایشی و بررسی جداسازی داده دو حساب
- ساخت/ویرایش/حذف تسک و روتین و بررسی ماندگاری
- همگام‌سازی دو دستگاه با یک حساب
- ثبت توکن دستگاه و دریافت Push در حالت foreground و background
- بررسی اعلان زمان‌بندی‌شده و عدم ارسال یادآوری روتین تأییدشده

## محدودیت و امنیت
Firebase Web config در برنامه وب قابل مشاهده است و به‌تنهایی رمز محسوب نمی‌شود. هرگز Service Account JSON، کلید خصوصی Admin SDK یا رمز کاربران را در مخزن عمومی یا چت قرار نده. Worker با Service Account دسترسی مدیریتی دارد و مستقل از Firestore Rules عمل می‌کند.

در نسخه فعلی قابلیت داخل‌برنامه‌ای خروجی‌گرفتن، واردکردن، پشتیبان‌گیری یا بازیابی فایل وجود ندارد.


## تم‌ها
پنج تم Loki، Spider، Theme 1، Theme 2 و Theme 3 در این نسخه فعال هستند؛ هرکدام حالت روشن و تاریک مستقل دارند.
