# دليل التشغيل والنشر — STYLE HOME CURTAINS

هذا الدليل يشرح تجهيز النظام مرة واحدة، وبعدها تصبح تحديثات الصور والمنتجات والطلبات من لوحة الإدارة ولا تحتاج تعديل الكود لكل منتج جديد.

## 1) الحسابات المطلوبة
- GitHub لحفظ كود المشروع وتشغيل بناء APK.
- Supabase لقاعدة البيانات وتسجيل دخول الإدارة ورفع الصور.
- Vercel لاستضافة نسخة الويب على رابط يمكن مشاركته مع العملاء.
- Android Studio فقط إذا رغبت في بناء APK يدويًا أو توقيع نسخة Release محليًا.

لا ترسل كلمة مرور أي حساب أو مفتاح `service_role` في المحادثة أو داخل ملفات المشروع.

## 2) إعداد Supabase وقاعدة البيانات
1. أنشئ مشروعًا جديدًا في Supabase واختر المنطقة الأقرب لعملائك.
2. من لوحة المشروع افتح **SQL Editor**.
3. افتح الملف `supabase/schema.sql` وانسخ محتواه كاملًا إلى SQL Editor ثم اضغط Run.
4. سيُنشئ الجداول `products`, `quote_requests`, `admin_users`، وسيُنشئ سياسات الحماية RLS وسلتي الصور `product-images` و`quote-attachments` ويضيف المنتجات الافتراضية.
5. لا تعطل RLS ولا تجعل جدول الطلبات عامًا. سياسة النظام تسمح للعميل بإنشاء طلب فقط، بينما قراءة الطلبات وتعديلها محصورة بحسابات الإدارة.

## 3) إنشاء حساب المدير
1. في Supabase افتح **Authentication > Users > Add user**.
2. أنشئ بريدًا إلكترونيًا خاصًا بالإدارة وكلمة مرور قوية، وفعّل تأكيد البريد للمستخدم من لوحة التحكم إذا ظهر الخيار.
3. افتح المستخدم وانسخ UUID الخاص به.
4. افتح `supabase/CREATE_ADMIN.sql`، واستبدل `PASTE_AUTH_USER_UUID_HERE` بالـ UUID الذي نسخته، ثم نفّذ SQL.
5. سجّل الدخول في الموقع من تذييل الصفحة > دخول الإدارة.

لا يوجد رمز مرور افتراضي داخل التطبيق. لا تضف المستخدم إلى `admin_users` إلا إذا كان مديرًا مخولًا.

## 4) مفاتيح الاتصال وإعداد البيئة
من لوحة Supabase افتح Project Settings > API أو Connect، وانسخ:
- Project URL.
- Publishable key (أو anon public key في المشاريع القديمة).

أنشئ ملفًا باسم `.env` في جذر المشروع من نسخة `.env.example` وأدخل:

```env
VITE_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxxxxxxxx
```

هذه مفاتيح عميل عامة، ويجب أن تعتمد الحماية على سياسات RLS. لا تستخدم `service_role` مطلقًا في تطبيق الويب أو APK.

## 5) النشر على GitHub
### طريقة الرفع عبر جهاز كمبيوتر
1. فك ضغط `STYLE_HOME_CURTAINS_PROJECT.zip`.
2. أنشئ مستودعًا جديدًا في GitHub باسم `style-home-curtains` واجعله Private في البداية إن رغبت.
3. ارفع محتويات المجلد إلى المستودع (وليس ملف ZIP نفسه)، مع إظهار الملفات المخفية مثل `.github` و`.gitignore`.
4. تأكد أن ملف `.github/workflows/android-apk.yml` موجود في الفرع `main`.

### طريقة Termux على Android
بعد فك ضغط المشروع في مجلد يمكن لـ Termux الوصول إليه:

```bash
pkg update
pkg install git
cd /path/to/STYLE_HOME_CURTAINS
 git init
 git add .
 git commit -m "Initial STYLE HOME project"
 git branch -M main
 git remote add origin https://github.com/USERNAME/style-home-curtains.git
 git push -u origin main
```

استبدل `USERNAME` باسم حسابك. قد يطلب GitHub تسجيل الدخول أو Token؛ استخدم تسجيل الدخول الرسمي ولا تضع التوكن داخل الملفات.

## 6) إعداد GitHub Actions لبناء APK متصل بالسحابة
في المستودع افتح Settings > Secrets and variables > Actions > Variables، وأضف متغيرين:
- `VITE_SUPABASE_URL` = رابط مشروع Supabase.
- `VITE_SUPABASE_PUBLISHABLE_KEY` = المفتاح العام Publishable.

بعدها افتح Actions > Build STYLE HOME Android APK > Run workflow. انتظر نجاح جميع الخطوات، ثم افتح تشغيل Workflow ونزّل الملف Artifact باسم `STYLE-HOME-Android-APK`. بداخله ملف `app-debug.apk`.

إذا لم تضف متغيرات Supabase سيُبنى التطبيق في وضع المعاينة المحلي، لذلك لا توزّع ذلك البناء بوصفه نسخة تشغيل إنتاجية.

## 7) استضافة الموقع عبر Vercel
1. سجّل الدخول إلى Vercel واختر Add New > Project.
2. اربط مستودع GitHub الذي أنشأته.
3. إعدادات البناء:
   - Framework: Vite.
   - Build command: `npm run build`.
   - Output directory: `dist`.
4. من Environment Variables أضف المتغيرين نفسيهما `VITE_SUPABASE_URL` و`VITE_SUPABASE_PUBLISHABLE_KEY` لبيئات Production وPreview.
5. اضغط Deploy.
6. بعد النشر افتح رابط الموقع على هاتف Android وتأكد من ظهور الصور وإمكانية تسجيل دخول المدير وتجربة طلب جديد.

كل Push إلى الفرع المتصل يعيد نشر الموقع تلقائيًا عبر تكامل Vercel مع GitHub.

## 8) تثبيت APK ومشاركته
- المشروع يستخدم Capacitor 8 ويتطلب في مسار البناء Android SDK Platform 36 وJava 21. لتجهيز بيئة Android Studio محلياً استخدم إصدار Android Studio حديثاً يدعم API 36، وثبّت Android SDK Platform 36 وBuild Tools 36.0.0 وJDK 21.
- APK الناتج من Workflow هو Debug APK موقّع تلقائيًا بمفتاح debug، ويمكن تثبيته مباشرة على أجهزة Android للاختبار والمشاركة المحدودة.
- على الهاتف: نزّل APK، وافق على السماح بالتثبيت من المصدر الذي استخدمتَه، ثم ثبّته.
- قبل إطلاق واسع أو نشر Google Play، أنشئ مفتاح توقيع Release خاصًا بالمحل واحفظ نسخة احتياطية آمنة منه. لا ترفع ملف keystore أو كلمات مروره إلى المستودع.
- لبناء Release: على كمبيوتر مثبت عليه Android Studio، نفّذ `npm install` ثم `npm run build` ثم `npx cap add android` (مرة واحدة فقط) ثم `npx cap sync android`، وافتح `android/` في Android Studio، واختر Build > Generate Signed Bundle / APK > APK > Create new keystore. احتفظ بالـ keystore وكلمات المرور في مكان آمن مستقل. أنشئ Release APK وجرّبه على جهاز حقيقي قبل مشاركته.

التطبيق مبني بـ Capacitor 8؛ دليل Capacitor الرسمي يشرح إضافة مشروع Android ومزامنته وفتحه في Android Studio: https://capacitorjs.com/docs/android

## 9) استخدام لوحة الإدارة يوميًا
- **طلبات التسعير:** يظهر رقم الطلب وبيانات العميل والمقاسات والخدمة والصورة المرفقة. اختر حالة الطلب، أضف السعر والملاحظات ثم احفظ. زر واتساب يجهّز رسالة للعميل.
- **إدارة المنتجات:** أضف المنتج واسمه وتصنيفه والوصف والصورة، ويمكن إبراز المنتج في الرئيسية. تستطيع تعديل بيانات المنتج أو تبديل صورته أو إخفاءه أو حذفه.
- لا توجد أسعار عامة ثابتة؛ اكتب السعر في الطلب بعد مراجعة المقاسات والخامة والملحقات والتركيب.

## 10) فحص ما قبل إطلاق العملاء
- جرب إرسال طلب من هاتف مختلف، وتأكد أنه يظهر في لوحة الإدارة بحساب المدير.
- جرّب رفع صورة نافذة وحاول فتحها من حساب الإدارة.
- جرّب إضافة منتج وصورة جديدة ثم تحقق من ظهوره في المعرض العام.
- اختبر الأرقام وروابط واتساب والاتصال من بلد العملاء.
- تحقق من سياسات الخصوصية وشروط الخدمة وفق نظام البلد قبل الإطلاق.

## ملاحظات مهمة
- الموقع وطلبات العملاء وقاعدة البيانات ثلاثة أجزاء مترابطة: استضافة Vercel وحدها لا تخزن الطلبات؛ Supabase هو مخزن البيانات.
- لا أستطيع إنشاء حسابات أو ربط مستودع خاص بك أو النشر إلى حساباتك من دون اتصال GitHub/Vercel وبيانات مشروع Supabase التي تتحكم بها أنت. ملفات الربط والإعداد موجودة في هذه الحزمة.
- لا تشارك ملف `.env` أو كلمات المرور أو مفاتيح الإدارة. ملف `.gitignore` يستثني `.env`.
