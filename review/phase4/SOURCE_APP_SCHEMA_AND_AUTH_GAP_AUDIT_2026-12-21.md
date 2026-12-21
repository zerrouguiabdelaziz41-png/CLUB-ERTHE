# تدقيق مخطط قاعدة البيانات ومخاطر Auth من مصدر التطبيق — 2026-12-21

## النطاق
مراجعة قراءة فقط لفرع main. لم يتم تنفيذ SQL أو تعديل Supabase. لا يتضمن هذا التقرير ادعاءً بأن RPC أو الجداول موجودة في قاعدة البيانات؛ بل يوثق اعتماد التطبيق عليها.

## ملفات المصدر
- src/lib/clubRepository.ts — SHA 065ba826f6d63ea80988903f836cc89deff7de42
- src/types.ts — SHA 2cb2a59c8314ee6bd6a75fca12d1db9ab73a0fc9
- src/lib/supabase.ts — SHA 32b3ea810c63b6130e09def4bf547c0b73a4300d
- تمت مراجعة مواضع Auth في src/App.tsx وAccountPage.tsx وMembershipVerificationPage.tsx.

## الجداول التي يستعملها التطبيق
profiles, profile_responsibilities, responsibilities, site_settings, activities, news, events, activity_registrations, event_registrations, membership_requests, organizer_requests, contact_submissions, notifications.

ملاحظة: notifications مستعملة مباشرةً في AccountPage.tsx خارج clubRepository.ts. وclub-media هي Storage bucket وليست جدولاً.

## RPC call sites
في clubRepository.ts:
- get_public_registration_counts(p_activity_ids, p_event_ids)
- get_my_news_submissions()
- register_guest_for_activity(p_activity_id, p_full_name, p_phone, p_email, p_age, p_gender, p_education_stage, p_interests, p_notes)
- register_for_activity(p_activity_id, p_applicant_age, p_applicant_gender, p_applicant_email, p_education_stage, p_interests, p_notes)
- issue_activity_certificate(p_registration_id)
- review_activity_registration(p_registration_id, p_status)
- review_event_registration(p_registration_id, p_status)
- review_membership_request(p_request_id, p_status)
- set_member_membership_status(p_profile_id, p_status)
- review_organizer_request(p_request_id, p_status)
- register_for_event(p_event_id)
- cancel_event_registration(p_event_id)
- cancel_activity_registration(p_activity_id)

في AccountPage.tsx وMembershipVerificationPage.tsx:
- admin_list_membership_cards()
- get_my_membership_card_token()
- admin_revoke_membership_card_token(p_profile_id, p_note)
- verify_membership_card(p_token)

الإجمالي 17 call sites مؤكدة. هذا لا يثبت وجود التعريفات في DB ولا يحدد return types أو صلاحيات التنفيذ.

## متطلبات Auth المؤكدة
App.tsx يرسل مع signUp metadata: full_name, phone, interests, applicant_age, applicant_bio, motivation. يقرأ التطبيق بعد ذلك profiles: id, full_name, phone, avatar_url, membership_status, membership_number, created_at.
تعليق المصدر يصرح بأن Auth trigger ينشئ profile، وأن فهرس DB هو المرجع النهائي لتفرّد الهاتف. وتعالج الواجهة خطأ باسم profiles_phone_unique_normalized. يجب مطابقة trigger والفهرس الموجودين قبل أي migration وعدم افتراض تعريفهما.

## قيود وحقول مهمة من عمليات التطبيق
- site_settings: upsert onConflict=key؛ يلزم قيد فريد على key.
- membership_requests: الإدخال يتضمن applicant_bio إضافة إلى applicant_email/phone/age/gender وmotivation/status.
- organizer_requests: إدخال profile_id/motivation/status؛ الواجهة تتوقع unique violation عند طلب pending مكرر.
- contact_submissions: يسمح بإدخال زائر profile_id=null؛ سياسة الزائر ينبغي أن تكون INSERT فقط.
- notifications: read_at في الصف نفسه؛ Realtime INSERT مع مرشح profile_id؛ تحميل آخر 50 إشعاراً.
- profile_responsibilities: assigned_by وassigned_at وends_at، مع منع ازدواج التكليف النشط والتحقق من التفويض داخل DB.
- events: يستخدم select('*')؛ يجب حسم كل الأعمدة قبل اعتماد DDL.
- activity_registrations: يدعم guest وauthenticated مع بيانات applicant وحالات pending/waitlisted/registered/attended/rejected/cancelled بحسب الاستعمال.
- event_registrations: الاسم والهاتف والبريد وprofile_id وحالات التسجيل.
- profiles: تحديث full_name/phone/bio/avatar_url؛ التطبيع والفهرس الفريد للهاتف مطلوبان.
- responsibilities: permissions وis_active جزء من التفويض.

## Storage
Bucket club-media. المسارات: <uid>/avatars/<uuid>.(jpg|png|webp)، أو <uid>/<news|activities|events|homepage|gallery>/<uuid>.<ext>. الواجهة تقبل JPEG/PNG/WEBP حتى 5 MiB وتستخدم upsert=false وgetPublicUrl. يلزم ربط أول مجلد بـ auth.uid() بسياسات Storage، واتخاذ قرار صريح حول public access.

## فجوات تمنع SQL نهائياً
1. إثبات Auth trigger وسلوكه مع تأكيد البريد وغياب session، وضمان إنشاء profile واحد.
2. إثبات التعبير الفعلي لفهرس profiles_phone_unique_normalized، خصوصاً تطبيع بادئات الجزائر والصيغ الدولية.
3. إدراج applicant_bio في membership_requests.
4. حسم جميع أعمدة events لأن التطبيق يقرأ select('*').
5. تثبيت status vocabulary؛ الواجهة تستعمل pending/waitlisted/registered/attended/rejected/cancelled في التسجيلات، مع تحويلات إلى approved/pending/rejected في أنواع الواجهة. لا تخلط التخزين وعرض الواجهة.
6. تحديد return type لكل RPC من استهلاك النتيجة، ثم مطابقة grants وSECURITY DEFINER وsearch_path.
7. مراجعة RLS مستقلاً؛ فحماية React ليست حاجزاً أمنياً.
8. تثبيت أسماء FK المستخدمة في PostgREST مثل membership_requests_profile_id_fkey وorganizer_requests_profile_id_fkey وprofile_responsibilities_profile_id_fkey.
9. مراجعة كامل select/insert/update/delete في الصفحات خارج repository قبل تثبيت DDL.

## القرار
لا تُنشأ ولا تُطبّق migration بعد. يجب إكمال جرد الحقول والـRPC وتعريف Auth/RLS/Storage أولاً، ثم تجهيز SQL للمراجعة وتطبيقه على Staging حصراً بعد التحقق. الإنتاج خارج النطاق.