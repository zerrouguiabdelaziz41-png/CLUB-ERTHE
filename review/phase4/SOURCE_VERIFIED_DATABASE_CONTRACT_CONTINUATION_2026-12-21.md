# استكمال مراجعة عقد قاعدة البيانات من مصدر التطبيق — 2026-12-21

## النطاق
قراءة فقط لفرع `main` من المستودع `zerrouguiabdelaziz41-png/CLUB-ERTHE`، مع فحص مخطط `public` وسجل migrations في مشروع الاختبار `CLUB-ERTHE-STAGING`. لم يتم تنفيذ SQL أو تعديل قاعدة البيانات.

## ملفات المصدر التي تمت مراجعتها
- `src/lib/clubRepository.ts` — SHA: `065ba826f6d63ea80988903f836cc89deff7de42`
- `src/App.tsx` — تمت مراجعة مسارات المصادقة وتهيئة الحساب.
- `src/pages/AccountPage.tsx` — تمت مراجعة استدعاءات بطاقات العضوية والإشعارات.
- `src/pages/MembershipVerificationPage.tsx` — تمت مراجعة استدعاء التحقق من البطاقة.
- `src/types.ts` — SHA: `2cb2a59c8314ee6bd6a75fca12d1db9ab73a0fc9`
- `src/lib/supabase.ts` — SHA: `32b3ea810c63b6130e09def4bf547c0b73a4300d`

## تأكيدات من الكود
1. يستخدم التطبيق Supabase Auth عبر `getSession`, `onAuthStateChange`, `signInWithPassword`, `signUp`, `signOut`، ويقرأ ملف المستخدم من `profiles`.
2. يعتمد تفويض الواجهة على `responsibilities` و`profile_responsibilities` وحالة العضوية. نوع الدور في `src/types.ts` هو `member | supervisor | admin`.
3. استدعاء التحقق من بطاقة العضوية مؤكد: `verify_membership_card({ p_token })` في صفحة `MembershipVerificationPage.tsx`.
4. استدعاءات سجل وإصدار/إلغاء رموز البطاقات مؤكدة من `AccountPage.tsx`: `admin_list_membership_cards()`, `get_my_membership_card_token()`, `admin_revoke_membership_card_token(p_profile_id, p_note)`.
5. اشتراك Realtime مؤكد على INSERT في `public.notifications` مع مرشح `profile_id=eq.<userId>`. ويقرأ التطبيق حقول `id,title,message,link,read_at,created_at`.
6. Storage bucket المستعملة هي `club-media`. الرفع يتم إلى مسار `<userId>/<folder>/<uuid>.<extension>`، والمجلدات المقبولة في الدالة: `news | activities | events | homepage | gallery`. الأنواع المقبولة في الواجهة: JPEG وPNG وWEBP، والحد 5 MiB، و`upsert: false`. يستعمل التطبيق `getPublicUrl`.
7. منطق التطبيق يتحقق من بعض قواعد الأعمال في العميل، مثل صحة نطاق التاريخ والسعة غير السالبة، لكنه لا يغني عن قيود قاعدة البيانات وسياسات RLS.

## RPC المؤكدة من مواضع الاستدعاء
الأسماء التالية مثبتة في مواضع الاستدعاء التي تمت مراجعتها في ملفات التطبيق:
- `get_public_registration_counts(p_activity_ids, p_event_ids)`
- `get_my_news_submissions()`
- `register_guest_for_activity(...)`
- `register_for_activity(...)`
- `issue_activity_certificate(p_registration_id)`
- `review_activity_registration(p_registration_id, p_status)`
- `review_event_registration(p_registration_id, p_status)`
- `review_membership_request(p_request_id, p_status)`
- `set_member_membership_status(p_profile_id, p_status)`
- `review_organizer_request(p_request_id, p_status)`
- `register_for_event(p_event_id)`
- `cancel_event_registration(p_event_id)`
- `cancel_activity_registration(p_activity_id)`
- `admin_list_membership_cards()`
- `get_my_membership_card_token()`
- `admin_revoke_membership_card_token(p_profile_id, p_note)`
- `verify_membership_card(p_token)`

ملاحظة: تأكيد وجود call site لا يثبت وحده تعريف الدالة في قاعدة البيانات أو أمانها أو نوع إرجاعها. يجب استخراج return types من استهلاك كل نتيجة ومقارنتها بأي migrations موجودة قبل إعداد SQL النهائي.

## فحص قاعدة الاختبار
- المشروع: `CLUB-ERTHE-STAGING`
- project ref: `aogqvabdzhbmeoldkkpc`
- فحص `public` باستخدام قائمة الجداول التفصيلية: لا توجد جداول.
- سجل migrations: لا توجد migrations.
- هذا الفحص لا يدّعي خلو schemas النظامية، بل يخص جداول التطبيق في `public` وسجل migrations الذي أعادته أداة Supabase.

## نقاط لا تزال تمنع اعتماد SQL نهائي
1. استخراج كامل لحمولات INSERT/UPDATE/UPSERT وقيود DELETE لكل جدول، بما فيها جميع الاستدعاءات خارج repository.
2. تدقيق return shapes لجميع RPC، بما فيها حالات null/array/record.
3. استكمال تعريف الأعمدة والأنواع وnullability والافتراضيات والعلاقات والفهارس من جميع call sites.
4. تدقيق سياسات RLS وGRANT وملكية الدوال و`SECURITY DEFINER`، وعدم افتراض أن تحقق الواجهة كافٍ.
5. مراجعة سياسات Storage لتطابق المسار وMIME والحد الأقصى، مع الانتباه إلى أن public URL يتطلب قراراً واضحاً بشأن علنية الملفات.
6. فحص تعريفات Auth triggers وإنشاء profile، وأي migrations/DDL محفوظة في المستودع قبل صياغة migration جديدة.

## قرار المرحلة
لا تُنشأ ولا تُطبّق migration في هذه المرحلة. الخطوة التالية هي إكمال جرد الكتابة والقراءة ونتائج RPC ثم صياغة SQL للمراجعة أولاً. أي تجربة DDL لاحقة تكون على Staging فقط وبعد مراجعة نص migration؛ الإنتاج غير مستهدف.
