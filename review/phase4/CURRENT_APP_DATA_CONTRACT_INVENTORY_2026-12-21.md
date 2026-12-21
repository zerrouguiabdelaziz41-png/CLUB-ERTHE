# Current application data contract — source inventory checkpoint

Date: 2026-12-21  
Branch: `main`  
Repository: `zerrouguiabdelaziz41-png/CLUB-ERTHE`  
Supabase staging project: `aogqvabdzhbmeoldkkpc`

## 1. Current staging state (read-only verification)

The staging project `CLUB-ERTHE-STAGING` is `ACTIVE_HEALTHY`, PostgreSQL 17.12. A fresh read-only inspection returned:
- `public` tables: none.
- recorded migrations: none.

No SQL or schema changes were executed during this checkpoint. Production project `tsuqevlgkbvheenauplv` was not accessed or modified in this checkpoint.

## 2. Directly observed Postgres tables

The following names are used in PostgREST `.from(...)` calls across the current app sources (`src/lib/clubRepository.ts`, `src/App.tsx`, and `src/pages/AccountPage.tsx`):

1. `profiles`
2. `profile_responsibilities`
3. `responsibilities`
4. `site_settings`
5. `activities`
6. `news`
7. `events`
8. `activity_registrations`
9. `event_registrations`
10. `membership_requests`
11. `organizer_requests`
12. `contact_submissions`
13. `notifications`

Storage bucket observed separately: `club-media` (not a Postgres table).

## 3. Directly observed RPC calls

### In src/lib/clubRepository.ts
| RPC | Arguments observed at call site |
|---|---|
| `get_public_registration_counts` | `p_activity_ids`, `p_event_ids` |
| `get_my_news_submissions` | none |
| `register_guest_for_activity` | `p_activity_id`, `p_full_name`, `p_phone`, `p_email`, `p_age`, `p_gender`, `p_education_stage`, `p_interests`, `p_notes` |
| `register_for_activity` | `p_activity_id`, `p_applicant_age`, `p_applicant_gender`, `p_applicant_email`, `p_education_stage`, `p_interests`, `p_notes` |
| `issue_activity_certificate` | `p_registration_id` |
| `review_activity_registration` | `p_registration_id`, `p_status` |
| `review_event_registration` | `p_registration_id`, `p_status` |
| `review_membership_request` | `p_request_id`, `p_status` |
| `set_member_membership_status` | `p_profile_id`, `p_status` |
| `review_organizer_request` | `p_request_id`, `p_status` |
| `register_for_event` | `p_event_id` |
| `cancel_event_registration` | `p_event_id` |
| `cancel_activity_registration` | `p_activity_id` |

### Additional calls in src/pages/AccountPage.tsx
| RPC | Arguments observed at call site |
|---|---|
| `admin_list_membership_cards` | none |
| `get_my_membership_card_token` | none |
| `admin_revoke_membership_card_token` | `p_profile_id`, `p_note` |

**Total directly observed RPC names: 16.** The database return types and full SQL contracts are not available from call sites alone and remain to be verified. The report's previous 13-RPC inventory was incomplete because it omitted the three membership-card RPCs used directly in `AccountPage.tsx`.

## 4. Important observed column contracts

These are source-observed columns, not a complete DDL proposal. Types, nullability, defaults, constraints, FK actions, and every optional field must still be checked against all call sites and TypeScript mapping functions.

### profiles
Observed reads/writes include:
`id, full_name, phone, bio, avatar_url, membership_status, membership_number, created_at`.
Other profile fields may be required by Auth bootstrap and types; do not infer their final schema from this short select list.

### profile_responsibilities
Observed:
`id, profile_id, responsibility_id, assigned_at, ends_at, assigned_by`.
Related nested reads use `responsibilities(code, name, description, permissions, is_active)` and `profiles(full_name, membership_status)`.

### responsibilities
Observed:
`id, code, name, description, permissions, is_active`.

### site_settings
Observed:
`key, value, updated_by, updated_at`.
The app uses keys `homepage`, `about_page`, `contact_page`, and `social_links`; writes use upsert with conflict target `key`.

### activities
Observed selected fields:
`id, title, description, location, starts_at, ends_at, cover_image_url, status, created_by, created_at, updated_at, category, capacity, age_group, supervisor_name, supervisor_id, content_type`.
Registration counts are fetched separately using `get_public_registration_counts`.

### news
Observed selected fields:
`id, title, excerpt, content, cover_image_url, status, created_by, published_at, created_at, updated_at, category, location, news_date`.
The news submission RPC maps at least `id, title, status, created_at, review_notes`.

### events
The app uses `select('*')`, so all columns are part of the current client contract. Insert/update fields observed include title, description, category, location, starts_at, ends_at, capacity, age_group, supervisor_name, cover_image_url, status, created_by, updated_at.

### activity_registrations
Observed:
`id, activity_id, profile_id, status, registered_at, applicant_name, applicant_phone, applicant_age, applicant_gender, applicant_email, education_stage, interests, notes`.
Nested relationships include `activities(title)` and `profiles(full_name, phone, avatar_url)`.

### event_registrations
Observed:
`id, event_id, profile_id, status, registered_at, full_name, phone, email`.
Nested relationships include `events(title)` and `profiles(full_name, phone)`.

### membership_requests
Observed:
`id, profile_id, motivation, status, created_at, applicant_email, applicant_phone, applicant_age, applicant_gender, reviewed_at` (the exact selected subsets vary by workflow).

### organizer_requests
Observed:
`id, profile_id, motivation, status, created_at`.

### contact_submissions
Observed:
`id, profile_id, name, email, subject, message, status, created_at`.
Public/member inserts and admin status updates must be distinguished in RLS.

### notifications
Observed:
`id, title, message, link, read_at, created_at, profile_id`.
The client subscribes to INSERT events filtered by `profile_id=eq.<userId>` and updates `read_at` for the current user's notification.

## 5. Corrections and cautions for the Google AI Studio report

- The claim that current app has no Supabase calls is contradicted by the current `main` branch.
- The claim that the app has no Storage bucket literal is contradicted by `clubRepository.ts`, which uploads to `club-media` and calls `getPublicUrl`.
- The app uses `notifications.read_at` per row. Do not replace it with a separate `notification_reads` table without first changing the application.
- The app uses `profile_responsibilities` and `responsibilities` as real tables. Do not replace these with a JSON permissions field only.
- The app uses `membership_requests`, `organizer_requests`, `events`, and `news`; the alternative names `membership_applications`, `workflow_requests`, `club_events`, and `news_articles` are not the current direct data-access contract.
- `AccountPage.tsx` contains three additional membership-card RPCs omitted from the initial inventory.

## 6. Next work required

1. Complete line-by-line extraction of all insert/update payloads and mapper functions.
2. Inspect the complete TypeScript model definitions and reconcile every nullable/optional property.
3. Extract the exact return fields for all 16 RPCs from consuming code.
4. Inspect remaining direct Supabase calls outside the main repository and AccountPage, including verification routes and realtime subscriptions.
5. Produce the migration design, RLS policy matrix, Auth trigger, Storage policies, and security tests.
6. Review the migration files before applying them to staging. Production remains out of scope.

## 7. Safety statement

This document is an evidence inventory, not a migration. No SQL was run and no project schema was changed.
