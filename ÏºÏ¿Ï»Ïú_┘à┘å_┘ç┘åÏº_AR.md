# ابدأ من هنا — STYLE HOME CURTAINS

## ماذا يوجد؟
- تطبيق معرض عربي RTL لستايل هوم، مبني بـ React + Vite + Capacitor 8.
- صور الشعار والستائر التي زودتني بها موجودة داخل `public/images/`.
- كتالوج 24 نموذجاً/نوعاً للستائر مع قسم كنب.
- نموذج طلب تسعير بالمقاسات والخدمة والموقع والصورة.
- لوحة إدارة محمية بـ Supabase Auth، لإدارة المنتجات والطلبات والأسعار والحالات.
- ملفات إعداد قاعدة البيانات والنشر وبناء APK.

## الترتيب الصحيح للتشغيل والنشر
1. أنشئ مشروع Supabase ونفذ `supabase/schema.sql` مرة واحدة.
2. أنشئ مستخدم مدير من Authentication > Users ثم نفذ `supabase/CREATE_ADMIN.sql` مع UUID الصحيح.
3. أضف `VITE_SUPABASE_URL` و`VITE_SUPABASE_PUBLISHABLE_KEY` إلى GitHub Actions Variables وإلى Vercel Environment Variables.
4. ارفع محتويات مجلد المشروع إلى مستودع GitHub، شاملاً المجلد المخفي `.github`.
5. شغّل workflow باسم `Build STYLE HOME Android APK` في تبويب Actions.
6. نزّل Artifact باسم `STYLE-HOME-Android-APK` واستخرج `app-debug.apk`.
7. اربط مستودع GitHub في Vercel وأدخل متغيرات Supabase ثم انشر الموقع.

التفاصيل المصورة وخطوات كل شاشة موجودة في `دليل_التشغيل_والنشر_AR.md` و`SUPABASE_SETUP_AR.md`.

## تنبيه قبل تسليم التطبيق للزبائن
يجب أولاً تنفيذ إعداد Supabase واختبار طلب حقيقي من جهاز آخر. البناء المحلي بدون إعداد Supabase يعمل كمعاينة فقط ولا ينقل طلبات الزبائن إلى لوحة الإدارة. ملف APK الناتج من workflow هو Debug APK للاختبار والمشاركة المباشرة خارج المتجر، وليس إصدار Google Play موقّعاً بمفتاح Release خاص بالمحل.
