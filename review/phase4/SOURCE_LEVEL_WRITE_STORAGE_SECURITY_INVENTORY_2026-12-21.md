# Phase 4 — source-level write, relationship, and Storage inventory

**Date:** 2026-12-21  
**Repository:** `zerrouguiabdelaziz41-png/CLUB-ERTHE` (`main`)  
**Purpose:** supplement `CURRENT_APP_DATABASE_CONTRACT_AND_STAGING_BASELINE_2026-12-21.md` with concrete operations found in the current `src/lib/clubRepository.ts`.

## 1. Confirmed write columns

This is a source-level inventory, not a final schema. Columns listed as conditional are only sent when the corresponding optional value exists.

### `profiles`
- Self-service updates: `full_name`, `phone`; avatar flow updates `avatar_url`.
- Membership application flow also updates `full_name`, `phone`, `bio`, and optionally `avatar_url`.
- Profile creation is expected to be handled by an Auth-to-profile database trigger or another trusted server-side process; the browser source does not create profiles directly.
- The client reads `id, full_name, phone, bio, avatar_url, membership_status, membership_number, created_at` and uses the profile UUID as the Auth user UUID.

### `profile_responsibilities`
- Insert: `profile_id`, `responsibility_id`, `assigned_by`.
- End assignment: `ends_at`.
- Read columns include `id, profile_id, responsibility_id, assigned_at, ends_at`.
- Nested joins require the profile FK name `profile_responsibilities_profile_id_fkey`.

### `responsibilities`
- Read: `id, code, name, description, permissions, is_active`.
- Permission arrays are consumed by the client, but they must be treated as display/UI hints only. Database authorization must independently evaluate trusted responsibility rows, active state, membership state, and expiry.

### `site_settings`
- Upsert: `key, value, updated_by, updated_at`, with conflict target `key`.
- Current keys written/read: `social_links`, `contact_page`, `about_page`, `homepage`.

### `activities`
- Insert: `title, description, content_type, category, location, starts_at, ends_at, cover_image_url, capacity, age_group, supervisor_name, supervisor_id, status, created_by`.
- Update: same editable content fields (with `supervisor_id` and image conditional), plus `updated_at`.
- Review update: `status, reviewed_by, reviewed_at, updated_at`, conditional on prior status `pending`.
- Delete is requested only after the client checks registration count; the database must still enforce integrity and authorization.
- Read includes `id, title, description, location, starts_at, ends_at, cover_image_url, status, created_by, created_at, updated_at, category, capacity, age_group, supervisor_name, supervisor_id, content_type`.

### `activity_registrations`
- Browser direct writes are not used for registration creation/review; the client calls RPCs.
- Read includes `id, activity_id, profile_id, status, registered_at, applicant_name, applicant_phone, applicant_age, applicant_gender, applicant_email, education_stage, interests, notes`.
- Nested joins: `activities(title)`, `profiles(full_name, phone, avatar_url)`.
- The client excludes `cancelled` rows in admin lists and recognizes `pending`, `waitlisted`, `registered`, and `attended` for member views. Do not collapse these states into a simpler enum without updating the app.

### `events`
- Insert: `title, description, category, location, starts_at, ends_at, capacity, age_group, supervisor_name, cover_image_url, status, created_by`.
- Update: same editable fields plus `updated_at`; image is conditional.
- Status update: `status, updated_at`.
- Reads currently use `select('*')`; the full column contract must be finalized from all UI mapping and form code before migration.

### `event_registrations`
- Creation and cancellation use RPCs.
- Read includes `id, event_id, profile_id, status, registered_at, full_name, phone, email`; some member views select only `id, event_id, status, registered_at`.
- Nested joins include `events(title)` and `profiles(full_name, phone)`.
- The client recognizes `pending`, `registered`, `attended`, `rejected`, and `cancelled` (cancelled is excluded from admin registration list).

### `news`
- Insert: `title, excerpt, content, cover_image_url, category, status, published_at, news_date, location, created_by`.
- Update: `title, excerpt, content, category, location, news_date`, optional `cover_image_url`, and `updated_at`.
- Review update: `status, reviewed_by, reviewed_at, published_at, updated_at`, conditional on prior status `pending`.
- Read: `id, title, excerpt, content, cover_image_url, status, created_by, published_at, created_at, updated_at, category, location, news_date`.

### `membership_requests`
- Insert: `profile_id, motivation, applicant_email, applicant_phone, applicant_age, applicant_gender, applicant_bio, status`.
- Read includes `id, profile_id, motivation, status, created_at, applicant_email, applicant_phone, applicant_age, applicant_gender`.
- Nested profile relation uses FK name `membership_requests_profile_id_fkey`.
- Review is performed through `review_membership_request`.

### `organizer_requests`
- Insert: `profile_id, motivation, status`.
- Read: `id, profile_id, motivation, status, created_at`, with profile name/phone.
- Nested profile relation uses FK name `organizer_requests_profile_id_fkey`.
- Review is performed through `review_organizer_request`.

### `contact_submissions`
- Public insert: `id, profile_id, name, email, subject, message, created_at`.
- Staff status update: `status`.
- The source intentionally does not request a returned row after public insert; public visitors are intended to have insert-only access.

## 2. Confirmed RPC inputs and behavior expectations

| RPC | Inputs | Client-side expectation |
|---|---|---|
| `get_public_registration_counts` | `p_activity_ids uuid[]`, `p_event_ids uuid[]` | Returns `kind, entity_id, registration_count` rows |
| `get_my_news_submissions` | none | Returns current user's submitted news records in a client-mappable shape |
| `register_guest_for_activity` | activity id, full name, phone, email, optional age/gender/education/interests/notes | Returns a registration identifier |
| `register_for_activity` | activity id, optional age/gender/email/education/interests/notes | Creates authenticated member registration |
| `issue_activity_certificate` | registration id | Returns certificate number, issue time, recipient name, activity title, optional activity date |
| `review_activity_registration` | registration id, status | Approve/reject authorized activity registration |
| `review_event_registration` | registration id, status | Approve/reject authorized event registration |
| `review_membership_request` | request id, status | Approve/reject membership application |
| `set_member_membership_status` | profile id, status | Change membership to approved/suspended states used by the app |
| `review_organizer_request` | request id, status | Approve/reject organizer request |
| `register_for_event` | event id | Register current authenticated user |
| `cancel_event_registration` | event id | Cancel current user's event registration |
| `cancel_activity_registration` | activity id | Cancel current user's activity registration |

The exact SQL argument types and return signatures must be checked against the UI call sites and tested on staging before the migration is considered complete.

## 3. Storage paths and operations

The only confirmed bucket is `club-media`.

- Avatar upload path: `<auth.uid()>/avatars/<uuid>.<jpg|png|webp>`.
- Club content upload path: `<auth.uid()>/<folder>/<uuid>.<jpg|png|webp>`, where folder is one of `news`, `activities`, `events`, `homepage`, `gallery`.
- Upload options: `upsert: false`, explicit content type, cache control 3600.
- The client calls `getPublicUrl` after upload.
- The bucket's public-read setting must be explicitly chosen and tested. Public URL generation alone does not prove that a bucket is public.
- A safe initial policy design should allow authenticated users to insert only under their own first path segment. Updates/deletes should be denied unless a concrete UI operation requires them. Public read should be enabled only if the club intentionally publishes these images.

## 4. Security-critical design notes

1. The browser uses the publishable/anon key, so RLS and function grants are mandatory.
2. The application performs direct inserts/updates/deletes on content tables. RLS must authorize each operation, not only SELECT.
3. Permission checks in TypeScript are not security boundaries. All privileged writes must be independently checked in RLS or trusted RPC code.
4. Users must not update `membership_status`, `membership_number`, responsibility assignments, review fields, or author IDs through self-service profile policies.
5. Assignment insertion/end operations and responsibility review must be restricted to trusted management permissions.
6. Registration capacity must be checked transactionally inside the RPC, not by a prior client count.
7. Public guest registration RPC needs strict validation, rate/abuse protection, and must not expose other participants' personal details.
8. The current use of `getPublicUrl` means image URL visibility should be treated as intentional public content; do not store private identity documents in this bucket.

## 5. Remaining verification before authoring migrations

- Extract the full `events` row shape and mapping, because the client uses `select('*')`.
- Inspect all app UI forms for validation limits and status transitions, then align database constraints.
- Inspect the entire profile bootstrap/auth flow and any existing auth trigger scripts in the repository tree.
- Confirm the intended first admin bootstrap method without exposing an unauthenticated privilege-escalation path.
- Confirm exact return types for every RPC and the expected output of `get_my_news_submissions`.
- Run the frontend build workflow to completion; its status at the last check was still in progress.
- Only after those items are resolved, author migrations and execute them on staging. Production must remain untouched.
