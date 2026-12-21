# Database schema readiness and integrity requirements — 2026-12-21

Repository: `zerrouguiabdelaziz41-png/CLUB-ERTHE`
Branch: `main`
Purpose: consolidate additional source-level integrity requirements before writing migrations. This is documentation only; no database changes were made.

## 1. Authentication and profile bootstrap

The current sign-up flow calls Supabase Auth `signUp` and sends these user metadata keys:
- `full_name`
- `phone`
- `interests`
- `applicant_age`
- `applicant_bio`
- `motivation`

The frontend explicitly comments that an Auth trigger writes the profile. Therefore the database implementation must include and test an `auth.users` → `public.profiles` bootstrap path, or an explicitly reviewed alternative that preserves the frontend contract. The profile primary key should map to the Auth user id. Do not treat user-editable `raw_user_meta_data` as a source of authorization.

The app expects:
- profile status values at least `pending`, `approved`, `suspended`, and `rejected` (some UI views map approved to active);
- `membership_number` to be nullable before approval and available after approval;
- phone normalization to be enforced by the database, not only by frontend validation;
- normalized phone uniqueness. The frontend specifically references a unique index named `profiles_phone_unique_normalized` and catches a duplicate-key error from it.
- phone values are normalized on sign-up to common Algerian formats, but profile edits also compare normalized digits. The database expression/index must define one canonical normalization rule and match the application.

The app changes email through Supabase Auth `updateUser`; it does not use a profiles.email field as the authoritative login email.

## 2. Request and workflow constraints

### Membership requests
Observed operations:
- pending request lookup by `profile_id` and `status`;
- insert of `profile_id`, `motivation`, `applicant_email`, `applicant_phone`, `applicant_age`, `applicant_gender`, `applicant_bio`, `status`;
- admin list/read and review through `review_membership_request`.
The frontend prevents a second pending request in normal flow, but this is race-prone unless the database has a partial unique index for one pending request per profile (or the RPC enforces the same transactionally).

### Organizer requests
- insert/read fields: `id`, `profile_id`, `motivation`, `status`, `created_at`, plus joined profile `full_name`, `phone`;
- duplicate pending request is handled as PostgreSQL error code `23505`, implying the database is expected to enforce uniqueness for active/pending requests;
- request statuses are `pending`, `approved`, `rejected`.

### Activity and event registrations
- The frontend prevents deletion of an activity/event if registrations exist, checking exact count first. This is a UI safeguard, not a concurrency-safe database constraint.
- Preserve registrations when an activity/event has history. Prefer restrictive foreign keys and status transitions over cascading deletion.
- Activity/event capacity is validated as nonnegative in frontend code; enforce nonnegative capacity in database constraints too.
- Registration RPCs must perform capacity checks and insert/update atomically to prevent overbooking under concurrent requests.
- Guest activity registration is supported. Its row must be allowed to have a null `profile_id` while retaining applicant identity/contact fields.
- Authenticated activity and event registrations should have a uniqueness rule consistent with the current one-registration-per-user-per-activity/event behavior. The current app reloads a registration with `maybeSingle()`, so duplicate rows for the same profile/entity would violate the expected shape.
- Preserve the status vocabulary used in UI: activity includes `pending`, `waitlisted`, `registered`, `attended`, `rejected`, `cancelled`; event includes `pending`, `registered`, `attended`, `rejected`, `cancelled`. RPC transitions should be explicit and validated.

## 3. Editorial and event contracts

### Activities
Observed fields include:
`id,title,description,content_type,category,location,starts_at,ends_at,cover_image_url,capacity,age_group,supervisor_name,supervisor_id,status,created_by,created_at,updated_at,reviewed_by,reviewed_at`.
`content_type` is sent as `activity` or `initiative`. Workflow values observed include `pending`, `published`, `rejected`; types also represent `draft`, `cancelled`, and `completed`, so final allowed values need a complete source audit before constraint design.

### News
Observed fields include:
`id,title,excerpt,content,cover_image_url,category,status,created_by,published_at,created_at,updated_at,location,news_date,reviewed_by,reviewed_at`.
Frontend workflow uses `pending`, `published`, `rejected`. The member submission RPC expects `review_notes` in its result, so the final function contract must decide whether this is a real column or a derived alias.

### Events
The application uses `select('*')` on `events`, so the full row contract is not yet closed. Writes confirm at least:
`title,description,category,location,starts_at,ends_at,capacity,age_group,supervisor_name,cover_image_url,status,created_by,updated_at`.
Type definitions include event status values `draft`, `pending`, `published`, `cancelled`, `completed`. The mapper and UI must be fully audited before freezing this table.

## 4. Settings and permissions

- `site_settings` uses a key/value JSON-like contract and upserts on conflict `key`. Known keys: `homepage`, `about_page`, `contact_page`, `social_links`.
- `updated_by` and `updated_at` are sent on writes. The `key` column must be unique.
- `responsibilities.permissions` is consumed as an array of permission strings. Codes seen include `activity_organizer`, `club_director`, and `admin_member`; permission strings include `manage_content`, `review_content`, `submit_content`, `manage_activities`, `review_activities`, `submit_activity`, `manage_governance`.
- Active assignments are selected where `ends_at` is null or in the future and the responsibility is active. Prevent overlapping active duplicate assignments transactionally, or ensure the assignment RPC handles this safely.
- `AccountRole` in the current TypeScript contract is `member | supervisor | admin`. Do not silently replace `supervisor` with `organizer` in the database without a deliberate coordinated application change. Responsibility codes are a separate concept from the AccountRole union.

## 5. Notifications and contact

- Notifications are selected for the signed-in account and updated by both `id` and `profile_id`; Realtime listens to INSERT events with a profile filter. RLS must enforce ownership on SELECT and UPDATE, and INSERT must be restricted to trusted/authorized writers.
- Contact messages can be submitted by authenticated or anonymous visitors. The frontend inserts an explicit UUID and timestamp and intentionally does not request a returned row for public visitors. Anonymous users should have INSERT-only access to narrowly defined columns, without SELECT/UPDATE/DELETE.
- Contact status values: `new`, `in_progress`, `resolved`.

## 6. Membership-card token security

- Public verification uses `verify_membership_card(p_token)`; admin listing and revocation use separate RPCs.
- The token storage model must never expose raw tokens in the admin list. Prefer storing a cryptographic hash of the token and compare hashes during verification.
- Token issuance, expiry, revocation, audit timestamp/note, membership suspension, and re-issuance must have explicit transactional semantics.
- Public verification must not reveal email, phone, bio, or internal profile identifiers. Return only the minimal display fields used by the verification page.
- Admin-only RPCs must revoke PUBLIC/anon execution and perform explicit administrator authorization. Public verification should be callable without authentication but must be rate-aware and reveal no information for invalid tokens.

## 7. Storage constraints

Bucket `club-media` is used with public URL generation and non-upsert uploads. Paths begin with the authenticated user id:
`<uid>/news/<uuid>.<ext>`, `<uid>/activities/<uuid>.<ext>`, `<uid>/events/<uuid>.<ext>`, `<uid>/homepage/<uuid>.<ext>`, `<uid>/gallery/<uuid>.<ext>`, `<uid>/avatars/<uuid>.<ext>`.
The application accepts JPEG, PNG, WEBP and checks a 5 MiB limit. Configure matching bucket limits/MIME types and policies that validate the first path segment against `auth.uid()`. Public reads are required if `getPublicUrl` is to work for public content; public read does not imply public writes.

## 8. Explicitly unresolved items (do not guess)

The following must be confirmed before DDL:
1. Exact data types and nullability for all columns, especially bilingual/JSON content, ages, phone, category, and event extra fields.
2. Full `events` row shape because the app uses `select('*')`.
3. Exact return type and SQL body for every RPC, including the scalar-vs-set return behavior of registration functions.
4. Exact Auth trigger implementation and error handling for duplicate normalized phone.
5. Whether `review_notes` is stored or computed for news submissions.
6. Full status vocabulary and transition graph for activities and event registrations.
7. Whether public content reads are anon-accessible and the exact RLS model for each table.
8. How admins are identified without relying on user-editable metadata.
9. Whether the project has any hidden/non-public schema objects or external setup not represented by the currently empty `public` schema.

## 9. Staging state — read-only verification

The linked project `CLUB-ERTHE-STAGING` is `ACTIVE_HEALTHY` (PostgreSQL 17.12). A fresh read-only check on 2026-12-21 returned:
- no tables in `public`;
- no recorded migrations;
- the Supabase issue checks returned no findings and marked security, performance, and health checks complete.
These issue checks do not validate the missing application schema, because no schema has been deployed yet.
No SQL was executed and no project state was modified.

## 10. Gate before migration authoring

Do not generate or apply production SQL yet. The next safe step is to finish a complete event mapper/field audit, inspect every page/component for implicit columns and statuses, then design a versioned migration set with:
- schema and constraints;
- Auth profile trigger;
- permission helpers and narrowly scoped RPCs;
- RLS and grants;
- Storage bucket and object policies;
- seed data for responsibilities;
- deterministic tests for auth, RLS, capacity races, registration uniqueness, and card token lifecycle.

All migrations must first be reviewed and tested against STAGING. Production is out of scope absent a separate explicit approval.
