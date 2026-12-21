# Current application ↔ Supabase contract and staging baseline

**Audit date:** 2026-12-21  
**Repository:** `zerrouguiabdelaziz41-png/CLUB-ERTHE`  
**Branch inspected:** `main`  
**Application source:** `src/lib/clubRepository.ts`, `src/lib/supabase.ts`, `src/types.ts`

## 1. Safety and staging baseline

The repository was inspected read-only. The staging project `CLUB-ERTHE-STAGING` (`aogqvabdzhbmeoldkkpc`, region `eu-west-1`) was also inspected read-only.

Observed staging state:
- Project status: `ACTIVE_HEALTHY`
- PostgreSQL: 17.12
- Public tables returned by the schema inspection: none
- Recorded migrations: none
- Edge Functions: none
- Security advisor findings: none
- Performance advisor findings: none

No SQL was executed and no production database object was changed. An empty staging schema is a clean baseline, not proof that the application is integrated or ready.

## 2. Current client configuration

The browser client is created in `src/lib/supabase.ts` using:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- persisted sessions, automatic token refresh, and URL session detection.

The browser client does not use a service-role key. Authorization must therefore be enforced by database RLS and carefully scoped RPC functions, not only by UI checks.

## 3. Current application tables

The current `src/lib/clubRepository.ts` references these 12 public tables:

| Table | Observed responsibilities |
|---|---|
| `profiles` | User profile, membership state/number, phone, bio, avatar |
| `profile_responsibilities` | Time-bounded assignment of responsibilities to profiles |
| `responsibilities` | Active responsibility definitions and permission arrays |
| `site_settings` | Key/value settings for homepage, about, contact, and social links |
| `activities` | Activity/initiative content, publication, organizer, dates, capacity |
| `activity_registrations` | Member and guest activity registration records |
| `events` | Event content, publication, dates, capacity |
| `event_registrations` | Event registration records |
| `news` | News content and moderation |
| `membership_requests` | Membership applications and review status |
| `organizer_requests` | Requests to become an activity organizer |
| `contact_submissions` | Public contact messages and staff status |

The bucket name `club-media` is a Storage bucket, not a database table.

**Committee scope:** the current source tree and current repository contract do not include committee workflows. Do not create committee tables, RPCs, or policies as part of this implementation.

## 4. Observed column contract

This inventory records columns explicitly selected or written by the current client. It is not a complete database schema; primary keys, defaults, nullability, foreign keys, constraints, and database-side generated columns still require design and tests.

- `profiles`: `id`, `full_name`, `phone`, `bio`, `avatar_url`, `membership_status`, `membership_number`, `created_at`.
- `profile_responsibilities`: `id`, `profile_id`, `responsibility_id`, `assigned_at`, `ends_at`.
- `responsibilities`: `id`, `code`, `name`, `description`, `permissions`, `is_active`.
- `site_settings`: `key`, `value`, `updated_by`, `updated_at`. The client upserts on conflict over `key`.
- `activities`: `id`, `title`, `description`, `location`, `starts_at`, `ends_at`, `cover_image_url`, `status`, `created_by`, `created_at`, `updated_at`, `category`, `capacity`, `age_group`, `supervisor_name`, `supervisor_id`, `content_type`.
- `activity_registrations`: `id`, `activity_id`, `profile_id`, `status`, `registered_at`, `applicant_name`, `applicant_phone`, `applicant_age`, `applicant_gender`, `applicant_email`, `education_stage`, `interests`, `notes`.
- `events`: the client selects `*`; it explicitly reads/writes `id`, `title`, `description`, `location`, `starts_at`, `ends_at`, `cover_image_url`, `status`, `category`, `capacity`, `age_group`, `supervisor_name`, and timestamps where present. Full event columns must be confirmed from source write objects before migration.
- `event_registrations`: `id`, `event_id`, `profile_id`, `status`, `registered_at`, `full_name`, `phone`, `email`.
- `news`: `id`, `title`, `excerpt`, `content`, `cover_image_url`, `status`, `created_by`, `published_at`, `created_at`, `updated_at`, `category`, `location`, `news_date`.
- `membership_requests`: `id`, `profile_id`, `motivation`, `status`, `created_at`, `applicant_email`, `applicant_phone`, `applicant_age`, `applicant_gender`, `applicant_bio`.
- `organizer_requests`: `id`, `profile_id`, `motivation`, `status`, `created_at`.
- `contact_submissions`: `id`, `profile_id`, `name`, `email`, `subject`, `message`, `status`, `created_at`.

Observed PostgREST relationships:
- `activity_registrations.activity_id → activities.id`
- `activity_registrations.profile_id → profiles.id`
- `event_registrations.event_id → events.id`
- `event_registrations.profile_id → profiles.id`
- `profile_responsibilities.profile_id → profiles.id`
- `profile_responsibilities.responsibility_id → responsibilities.id`
- `membership_requests.profile_id → profiles.id`
- `organizer_requests.profile_id → profiles.id`

The exact FK constraint names must match the nested relation aliases used by the source, including `profile_responsibilities_profile_id_fkey`, `membership_requests_profile_id_fkey`, and `organizer_requests_profile_id_fkey`.

## 5. RPC contract

The current application calls these 13 RPC names:

| RPC | Arguments supplied by the client |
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

The database implementation must additionally define and test return types and status semantics. In particular, public registration counts are consumed as rows with `kind`, `entity_id`, and `registration_count`; certificate issuance is consumed as an object with `certificate_number`, `issued_at`, `recipient_name`, `activity_title`, and optional `activity_date`.

## 6. Storage contract

The client uses bucket `club-media` and `upload` plus `getPublicUrl`. Avatar paths are generated as:

`<auth-user-id>/avatars/<random-uuid>.<jpg|png|webp>`

The bucket's public/private setting and policies were not present in staging and cannot be inferred from `getPublicUrl` alone. Inspect every media upload call before defining policies for activity, event, and news images. Do not create broad anonymous upload or overwrite permissions. Uploads use `upsert: false`.

## 7. Security and behavior requirements

- RLS must cover every exposed public table.
- Profile users must not be able to modify their own membership status, membership number, or responsibility assignments.
- Responsibility authorization must be based on database-controlled rows, active responsibility state, membership state, and assignment expiry; never trust client-provided role/permission metadata.
- Public contact creation needs a narrowly scoped insert policy; reading and status updates must be staff-only.
- Membership and organizer applications need owner-scoped reads/inserts and authorized review operations.
- Activity/event registration capacity must be enforced transactionally in the database, including concurrent requests and pending registrations where the app's status model reserves capacity.
- RPC EXECUTE grants must be explicit and least-privilege. Review every SECURITY DEFINER function for fixed `search_path` and internal authorization.
- Storage policies must enforce path ownership for profile uploads and staff authorization for managed content uploads.

## 8. Current blockers and next steps

1. The staging project is empty. A complete, compatible initial schema and migration set still needs to be authored.
2. The Phase 3 SQL archive is a different schema/workflow and must not be applied as-is.
3. The current source has direct table reads and writes; SELECT-only RLS policies are insufficient.
4. Several exact write payloads, event fields, and media upload path variants need final source-level extraction before SQL authoring.
5. No real JWT/RLS, Storage, registration concurrency, or end-to-end application test has yet been run against staging.

**Next implementation gate:** finish a column-by-column extraction of all source writes and media paths, then author a numbered migration set against this contract, apply it only to `CLUB-ERTHE-STAGING`, and run schema, advisor, RLS, Storage, and application build tests. Production remains untouched until staging passes and a separate rollout is approved.

## 9. Verification boundary

This document reflects the checked-in application source and the staging metadata observed on 2026-12-21. It does not claim that the application is connected to staging, that the database is deployed, or that production is ready.
