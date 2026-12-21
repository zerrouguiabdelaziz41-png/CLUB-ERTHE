# مصفوفة الوصول وRLS وعقد Storage — نادي إرث

التاريخ: 2026-12-21  
المصدر: الفرع `main` من `zerrouguiabdelaziz41-png/CLUB-ERTHE`  
النطاق: مراجعة ساكنة للمصدر فقط. لم ينفذ SQL ولم تتغير قاعدة البيانات.

## 1. النتيجة التنفيذية

تمت مراجعة `src/lib/clubRepository.ts` و`src/App.tsx` و`src/pages/AccountPage.tsx` و`src/pages/MembershipVerificationPage.tsx` و`src/types.ts` و`src/lib/supabase.ts`.

التطبيق يستخدم Supabase Auth وPostgREST وRPC وStorage. وتؤكد هذه المراجعة ضرورة بناء RLS حول نموذج الصلاحيات الفعلي، لا حول أدوار ثابتة فقط.

**ملاحظة أمنية جوهرية:** فحوص الصلاحيات في React مثل `permissionsForCurrentUser()` ليست حاجزاً أمنياً. يجب أن يعيد PostgreSQL التحقق من صلاحية كل عملية حساسة داخل RLS أو RPC؛ لأن العميل يستطيع استدعاء Data API مباشرة.

## 2. نموذج التفويض المؤكد من المصدر

- نوع الحساب في TypeScript: `member | supervisor | admin`.
- مصدر صلاحيات التشغيل هو `profile_responsibilities` مع `responsibilities.permissions`.
- التكليف نشط إذا كانت المسؤولية مفعلة و`ends_at` فارغة أو في المستقبل.
- يوجد استثناء تهيئة للمدير `club_director` مع عضوية pending.
- إنشاء النشاط بواسطة مشرف يتطلب مسؤولية `activity_organizer` فعالة وعضوية approved.
- لا تستخدم `raw_user_meta_data` لتقرير صلاحيات إدارية؛ فهي بيانات قابلة لتعديل المستخدم.
- يجب حماية جداول المسؤوليات بحيث لا يستطيع العضو منح نفسه صلاحيات أو تعديل permission codes.

## 3. مصفوفة الوصول المستهدفة

هذه متطلبات تصميم وليست تأكيداً على وجود سياسات حالية.

| الجدول | anon | المستخدم المسجل | المسؤول |
|---|---|---|---|
| profiles | لا قراءة شاملة | قراءة/تحديث صفه فقط | قراءة بيانات العضوية المطلوبة وإدارة الحالة عبر RPC |
| responsibilities | لا | قراءة المسؤوليات النشطة اللازمة | إدارة وفق صلاحية الحوكمة |
| profile_responsibilities | لا | قراءة تكليفاته فقط | قراءة وإسناد/إنهاء التكليف عبر تحقق DB |
| site_settings | قراءة مفاتيح الموقع العامة فقط | مثل anon | upsert وفق manage_content |
| activities | قراءة published فقط | المنشور وأنشطته التي يشرف عليها | إنشاء/تعديل/مراجعة/حذف وفق صلاحيات محددة |
| news | قراءة published فقط | المنشور وإرسالاته الخاصة عبر RPC | نشر/مراجعة/إدارة المحتوى |
| events | قراءة published فقط | الفعاليات المنشورة | إدارة الفعاليات وفق permission |
| activity_registrations | لا قراءة؛ التسجيل العام عبر RPC | صفوفه فقط | مراجعة الطلبات عبر RPC |
| event_registrations | لا قراءة؛ التسجيل عبر RPC | صفوفه فقط | مراجعة الطلبات عبر RPC |
| membership_requests | لا | إدخال وقراءة طلباته فقط | قراءة ومراجعة عبر RPC |
| organizer_requests | لا | إدخال وقراءة طلباته فقط | قراءة ومراجعة وفق صلاحية الحوكمة |
| contact_submissions | INSERT فقط، profile_id nullable | INSERT؛ لا قراءة للآخرين | قراءة وتحديث الحالة وفق صلاحية إدارة الرسائل |
| notifications | لا | قراءة وتحديث read_at لصفوفه فقط | إدراج عبر مسار موثوق |

### ضوابط إلزامية
1. سياسات UPDATE تحتاج `USING` و`WITH CHECK` معاً.
2. لا تمنح `authenticated` وصولاً عاماً إلى طلبات العضوية أو التسجيلات أو بيانات الأعضاء.
3. لا تمنح UPDATE عاماً على `profiles` إذا كان التطبيق يحتاج فقط تحديث الاسم والهاتف والنبذة والصورة؛ قيّد الأعمدة أو استخدم RPC.
4. صلاحيات المراجعة وتغيير العضوية وإدارة التكليفات وإصدار الشهادات ورموز البطاقات يجب التحقق منها داخل DB.
5. القيود الفريدة والمعاملات الذرية مطلوبة لمنع التسجيل المكرر وتجاوز السعة.
6. يجب أن تكون دوال SECURITY DEFINER قليلة، مع search_path ثابت، تحقق صريح من auth.uid()، وEXECUTE grants مقيدة.

## 4. عمليات الكتابة المؤكدة

### site_settings
upsert للمفاتيح `homepage`, `about_page`, `contact_page`, `social_links`.  
`key` يجب أن يكون فريداً لأن التطبيق يستخدم `onConflict: 'key'`. ويجب التحقق من `updated_by` وصلاحية `manage_content`.

### activities
- إنشاء بحالة pending، تحديث، حذف مشروط بعدم وجود تسجيلات، ومراجعة pending إلى published/rejected.
- الحقول المرصودة: `title, description, content_type, category, location, starts_at, ends_at, cover_image_url, capacity, age_group, supervisor_name, supervisor_id, status, created_by, reviewed_by, reviewed_at, updated_at`.
- يجب أن يتحقق DB من أن المشرف المختار منظم فعّال وعضويته معتمدة.

### news
- إنشاء pending أو published حسب الصلاحية، تحديث، مراجعة، حذف.
- الحقول المرصودة: `title, excerpt, content, cover_image_url, category, status, published_at, news_date, location, created_by, reviewed_by, reviewed_at, updated_at`.

### events
- يوجد إنشاء وتحديث وحذف وتغيير حالة.
- واجهة التطبيق تستخدم `select('*')`؛ لذلك يجب حسم جميع الأعمدة التي تقرؤها واجهة الأحداث قبل اعتماد DDL.

### registrations
- النشاط: `register_for_activity`, `register_guest_for_activity`, `cancel_activity_registration`, `review_activity_registration`.
- الفعالية: `register_for_event`, `cancel_event_registration`, `review_event_registration`.
- حالات النشاط تشمل `pending, waitlisted, registered, attended, rejected, cancelled`. واجهة العرض تختصر بعضها إلى approved/pending/rejected؛ يجب على RPC تحويل approved إلى الحالة المخزنة الصحيحة (غالباً registered) وعدم إدخال قيمة غير متوافقة.
- السعة والتكرار يجب حسمهما داخل معاملة DB، لا بفحص مسبق في React.

### membership and governance
- `membership_requests` insert يكتب `profile_id, motivation, applicant_email, applicant_phone, applicant_age, applicant_gender, applicant_bio, status`.
- المراجعة عبر `review_membership_request`، وتغيير حالة العضوية عبر `set_member_membership_status`.
- `organizer_requests` يرفض طلب pending مكرراً عبر unique violation.
- `profile_responsibilities` insert يكتب `profile_id, responsibility_id, assigned_by`، وإنهاء التكليف يحدّث `ends_at`.
- يلزم قيد يمنع التكليف النشط المكرر، والتحقق من صلاحية من يسند المسؤولية داخل DB.

### contact and notifications
- `contact_submissions`: INSERT عام مع `profile_id` nullable؛ UPDATE الحالة إلى `new | in_progress | resolved` إداري فقط.
- `notifications`: قراءة أحدث 50 صفاً، Realtime INSERT بفلتر `profile_id=eq.<uid>`، وتحديث `read_at` لصف المستخدم فقط.

## 5. Storage contract

Bucket: `club-media`.

المسارات المرصودة:
- `<uid>/avatars/<uuid>.(jpg|png|webp)`
- `<uid>/<news|activities|events|homepage|gallery>/<uuid>.<ext>`

قيود العميل: JPEG/PNG/WEBP، حد 5 MiB، و`upsert: false`. هذه القيود يجب تكرارها في إعدادات bucket والسياسات، لا الاكتفاء بالواجهة.

التطبيق يستدعي `getPublicUrl()`. يجب اتخاذ قرار صريح: إما bucket عامة لقراءة الصور المنشورة مع رفع مقيد بملكية المسار وصلاحية النشر، أو تعديل التطبيق لاستخدام signed URLs. استدعاء getPublicUrl وحده لا يثبت أن bucket عامة.

السياسات المطلوبة:
- أول مجلد يساوي `auth.uid()` عند رفع الصور الشخصية.
- لا انتحال UID ولا رفع إلى مجلدات غير مسموحة.
- فصل avatar عن صور المحتوى.
- حذف/استبدال الصور مقيد بمالكها وصلاحية إدارة المحتوى.
- تقييد MIME والحجم في إعدادات bucket.

## 6. RPC والعقود المرصودة

| RPC | المدخلات | النتيجة التي يستهلكها التطبيق |
|---|---|---|
| get_public_registration_counts | p_activity_ids, p_event_ids | rows: kind, entity_id, registration_count |
| get_my_news_submissions | لا شيء | rows: id,title,status,created_at,review_notes |
| register_guest_for_activity | بيانات النشاط والمتقدم | registration UUID scalar |
| register_for_activity | p_activity_id وبيانات المتقدم | النتيجة غير مستخدمة |
| issue_activity_certificate | p_registration_id | object: certificate_number, issued_at, recipient_name, activity_title, activity_date? |
| review_activity_registration | p_registration_id,p_status | النتيجة غير مستخدمة؛ الحالة المدخلة approved/rejected |
| review_event_registration | p_registration_id,p_status | النتيجة غير مستخدمة |
| review_membership_request | p_request_id,p_status | النتيجة غير مستخدمة |
| set_member_membership_status | p_profile_id,p_status | النتيجة غير مستخدمة؛ approved/suspended |
| review_organizer_request | p_request_id,p_status | النتيجة غير مستخدمة |
| register_for_event | p_event_id | النتيجة غير مستخدمة |
| cancel_event_registration | p_event_id | النتيجة غير مستخدمة |
| cancel_activity_registration | p_activity_id | النتيجة غير مستخدمة |
| admin_list_membership_cards | لا شيء | array registry؛ العقد التفصيلي في تقرير البطاقات |
| get_my_membership_card_token | لا شيء | string token |
| admin_revoke_membership_card_token | p_profile_id,p_note | النتيجة غير مستخدمة |
| verify_membership_card | p_token | object: valid,name,membership_number,status,issued_at,expires_at,message |

يجب حماية EXECUTE على RPC الإدارية، وفحص صلاحية المستدعي داخل جسم الدالة. كما يجب ألا تكشف verify_membership_card إلا الحد الأدنى من البيانات العامة.

## 7. نقاط ما زالت تمنع اعتماد migrations

1. حسم كامل أعمدة events بسبب select('*').
2. استخراج كل permission codes وربط كل عملية بها.
3. مراجعة أجسام RPC الفعلية، وSECURITY DEFINER/INVOKER وsearch_path وEXECUTE grants.
4. حسم سياسة public read لـ club-media وفحص إعدادات bucket في Staging.
5. فحص Auth trigger الذي ينشئ profiles، وتطبيع الهاتف والفهرس الفريد.
6. تثبيت أسماء FK والقيود والفهارس وأعمدة المراجعة من DDL نهائي.
7. اختبار RLS بأدوار anon وعضو ومسؤول ومستخدم غير مخوّل.

## 8. حالة التنفيذ

**تم:** مراجعة مصدرية لعمليات Auth والجداول والكتابة وStorage وRealtime وRPC، وصياغة مصفوفة وصول أولية.

**لم يتم:** لا SQL ولا migrations ولا تغييرات على Supabase، ولا اختبار فعلي لسياسات RLS.

**الخطوة التالية:** إكمال فحص مخططات الجداول وأجسام RPC والـ permission codes ثم تجهيز migrations قابلة للمراجعة والاختبار على Staging فقط. لا يُجرى أي نشر إلى Production دون موافقة صريحة واختبارات قبول ناجحة.


## 9. فجوات دقيقة إضافية رصدت في نقاط الاستدعاء

بعد مراجعة مسارات إنشاء وتحديث الفعاليات والأخبار وقراءة لوحة الموظفين، ظهرت النقاط التالية ويجب عدم إغفالها عند تنفيذ RLS:

1. `loadStaff()` ينفذ استعلامات على التسجيلات، الملفات الشخصية، طلبات العضوية، الرسائل، الفعاليات، المسؤوليات والتكليفات حتى عندما لا تكون صلاحيات المراجعة متاحة؛ يعتمد على RLS لإرجاع نطاق آمن أو صفوف فارغة. لذلك لا بد أن تكون سياسات SELECT على هذه الجداول دقيقة، وإلا قد تكشف بيانات أعضاء وطلبات خاصة.
2. `updateEvent()`, `updateEventStatus()`, `deleteEvent()`, `updateNews()`, `deleteNews()`, `updateActivity()` لا تجري جميعها فحص صلاحية صريحاً في العميل قبل الاستدعاء. هذا ليس مبرراً لفتحها؛ بل دليل إضافي على أن RLS يجب أن تفرض صلاحيات الإدارة/الملكية على UPDATE وDELETE.
3. إنشاء فعالية يفحص `manage_activities` في العميل، لكن تحديث الفعالية وحذفها لا يعيدان هذا الفحص. يجب أن تفرض DB نفس الصلاحية لكل العمليات، مع سياسة منفصلة إن كان هناك مالك مسموح له تعديل مسودة تخصه.
4. مراجعة النشاط والخبر تكتب `reviewed_by` و`reviewed_at` مباشرةً؛ يجب أن تمنع السياسات تزوير هذين الحقلين، وألا يستطيع المستخدم العادي نشر محتوى pending بتعديل مباشر.
5. `createNews()` يسمح بإنشاء pending مع `submit_content` أو published مع `manage_content`. أما update/delete فلا يظهر لهما فحص صلاحية عميل مماثل؛ يجب أن يقرر RLS إن كان صاحب المحتوى يستطيع تعديل طلبه المعلق فقط، ويمنع نشره بنفسه.
6. استعلامات `loadStaff()` تقرأ `responsibilities` النشطة و`profile_responsibilities` مع علاقات profiles. لا بد من قصر الوصول الشامل على `manage_governance`، وعدم السماح للعضو بتعداد تكليفات الآخرين.
7. في `updateMyProfile()`، فحص تكرار الهاتف في الواجهة ليس كافياً لمنع السباق؛ الفهرس الفريد على رقم الهاتف بعد التطبيع هو الحاجز النهائي. يجب توحيد تعبير التطبيع بين الفهرس والتحقق.
8. في `notifications`، التحديث يقيّد الصف بـ `id` و`profile_id`، لكن RLS يجب أن تفرض ملكية الصف أيضاً، ولا تسمح للمستخدم بتغيير `title/message/link/profile_id` عبر UPDATE عام.

### صلاحيات واجهة مرصودة حرفياً

- `manage_content`
- `submit_content`
- `manage_activities`
- `review_activities`
- `review_content`
- `manage_governance)
- `activity_organizer` (responsibility code، وليس permission)
- `club_director` (responsibility code للاستثناء الأولي)

هذه قائمة بالرموز التي ظهرت في المقاطع المفحوصة، وليست تأكيداً بأنها القائمة الكاملة في seed data. يجب فحص بيانات المسؤوليات الحالية ومصدر تهيئتها قبل اعتماد constraints أو seed migration.
