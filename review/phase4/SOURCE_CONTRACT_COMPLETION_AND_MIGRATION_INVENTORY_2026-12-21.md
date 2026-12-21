# Phase 4 — source contract completion and migration inventory

**Date:** 2026-12-21  
**Repository:** `zerrouguiabdelaziz41-png/CLUB-ERTHE` (`main`)  
**Target database:** `CLUB-ERTHE-STAGING` (`aogqvabdzhbmeoldkkpc`)  
**Scope:** Read-only source and staging inspection. No SQL, DDL, DML, Storage mutation, or production operation was performed.

## 1. Repository migration inventory

The current `main` Git tree was inspected recursively. It contains **no** `supabase/migrations/` directory, no canonical database migration sequence, and no deployable schema folder. It does contain two review-only SQL patches under `review/phase3-00-09/patches/`:

- `10_activity_participant_count_sync.sql`
- `11_remove_committee_system.sql`

These are not a complete schema bootstrap. The first targets the legacy `activities.participants_count` and `activity_participants` model, while the current frontend uses `activities` and `activity_registrations` and does not expose that legacy participant table as its active contract. The second is explicitly a committee-removal patch and includes an Auth trigger replacement against an earlier schema. Neither file is safe to treat as the initial migration for the current app.

The existing `review/phase3-00-09/LEGACY_SCHEMA_AND_RPC_REFERENCE.md` documents a legacy repository/migration history. That evidence is useful for preserving invariants, but it is not proof that the present staging database contains those objects or that the legacy schema matches current `main`.

## 2. Current source inventory — RPC result contracts

The following return expectations are confirmed by direct inspection of current call sites and their consumers. These are application contracts, not yet verified PostgreSQL function definitions.

| RPC | Inputs | Return contract consumed by frontend |
|---|---|---|
| `get_public_registration_counts` | `p_activity_ids uuid[]`, `p_event_ids uuid[]` | Set/array of rows with `kind`, `entity_id`, `registration_count`; `kind='activity'` maps to activity counts, other rows map to event counts. |
| `get_my_news_submissions` | none | Array of rows with `id`, `title`, `status`, `created_at`, `review_notes`. |
| `register_guest_for_activity` | `p_activity_id`, `p_full_name`, `p_phone`, `p_email`, `p_age`, `p_gender`, `p_education_stage`, `p_interests`, `p_notes` | Scalar registration identifier; frontend stringifies it and returns a pending request model. |
| `register_for_activity` | `p_activity_id`, `p_applicant_age`, `p_applicant_gender`, `p_applicant_email`, `p_education_stage`, `p_interests`, `p_notes` | Result is ignored; successful RPC completion is the success contract. |
| `issue_activity_certificate` | `p_registration_id` | Single object with `certificate_number`, `issued_at`, `recipient_name`, `activity_title`, optional `activity_date`. |
| `review_activity_registration` | `p_registration_id`, `p_status` | Result ignored; error/success only. Frontend sends `approved` or `rejected`. |
| `review_event_registration` | `p_registration_id`, `p_status` | Result ignored; error/success only. Frontend sends `approved` or `rejected`. |
| `review_membership_request` | `p_request_id`, `p_status` | Result ignored; error/success only. Used for approve and reject. |
| `set_member_membership_status` | `p_profile_id`, `p_status` | Result ignored; error/success only. Frontend status values include `approved` and `suspended`. |
| `review_organizer_request` | `p_request_id`, `p_status` | Result ignored; error/success only. |
| `register_for_event` | `p_event_id` | Result ignored; error/success only. |
| `cancel_event_registration` | `p_event_id` | Result ignored; error/success only. |
| `cancel_activity_registration` | `p_activity_id` | Result ignored; error/success only. |
| `admin_list_membership_cards` | none | Array; UI guards with `Array.isArray(data)` and renders a card registry. Exact field set must be frozen from every rendered property before DDL. |
| `get_my_membership_card_token` | none | Scalar string token; non-string/empty values are treated as unavailable. |
| `admin_revoke_membership_card_token` | `p_profile_id`, `p_note` | Result ignored; error/success only. |
| `verify_membership_card` | `p_token` | Single object matching `valid`, optional `name`, `membership_number`, `status`, `issued_at`, `expires_at`, `message`. |

Important: ignored RPC results do not imply that the function can be a no-op. Each write RPC still needs an authenticated identity check, database-side permission validation, input validation, explicit execute grants, and transactionally correct state transitions.

## 3. Critical registration distinction retained

The legacy reference documents a capacity reservation model distinct from public participant counts. In particular, a display count is not a capacity counter. Pending/registered/attended statuses may reserve capacity even where the public count intentionally reports only a subset. The current schema/RPC implementation must derive and test the exact current rules from the current frontend and approved business behavior; it must not copy legacy names blindly or use a public count as the concurrency guard.

Registration creation, review, and cancellation are RPC-only in the current client. Do not add broad direct INSERT/UPDATE policies to `activity_registrations` or `event_registrations` merely because staff can read these tables.

## 4. Storage and Auth bootstrap observations

The current client uses the `club-media` bucket, uploads with `upsert: false`, sets `contentType` from the uploaded image, and then calls `getPublicUrl`. Observed paths include:

- `<user-id>/avatars/<uuid>.<extension>`
- `<user-id>/<folder>/<uuid>.<extension>`

The content folder set includes `news`, `activities`, `events`, `homepage`, and `gallery`. Avatar upload paths are also used by membership and profile flows. Bucket public-read status is not established by the presence of `getPublicUrl`; it must be inspected/configured deliberately. Object policies must bind the first path segment to `auth.uid()` and separately authorize each folder by trusted database permissions. The browser-side TypeScript permission checks are not a security boundary.

The app's Auth signup metadata is user-supplied and must never become the source of authorization claims. The profile bootstrap trigger may use user metadata only for profile/application fields. Admin or responsibility grants must be assigned through trusted server-side database operations.

## 5. Staging inspection — read-only

The following were queried against `CLUB-ERTHE-STAGING`:

- `public` tables (verbose listing): **0**
- Supabase migration history: **0**
- Security advisors: **0 lints returned**
- Performance advisors: **0 lints returned**
- Health advisors: **0 lints returned**

The extension inventory showed standard platform extensions installed, including `pgcrypto`, `uuid-ossp`, `pg_stat_statements`, `pg_graphql`, `supabase_vault`, and `plpgsql`. No extension changes were made.

The zero advisor findings do not establish application readiness: an empty `public` schema cannot yet be evaluated for table-level RLS, RPC authorization, or Storage policy correctness. This inspection did not claim that all internal/system schemas are empty.

## 6. Remaining blockers before writing the first migration

1. Freeze the complete field-level shape of the `events` row, which the app currently reads using `select('*')`.
2. Freeze the complete membership-card registry row shape and verify all 17 RPC signatures/return types against an approved SQL implementation.
3. Inspect all UI forms for length/range validation and align DB constraints with actual client inputs.
4. Confirm Auth trigger lifecycle, phone normalization/index expression and the `profiles_phone_unique_normalized` error contract.
5. Decide public-read behavior for `club-media`; test anonymous and authenticated reads, own-folder uploads, cross-user path denial, and folder-specific authorization.
6. Define a complete schema migration and least-privilege RLS matrix for all 13 current application tables.
7. Implement and test transactional capacity, duplicate-registration, cancellation, review, certificate, membership-card and responsibility-assignment workflows.
8. Add migration tests and a disposable staging test plan, then apply only to staging after static review. Production remains out of scope.

## 7. Decision

**Do not execute either legacy SQL patch as a bootstrap migration. Do not create partial migrations yet.** The current staging database is empty in `public`, and the repository has no current canonical migration sequence. The next safe deliverable is a complete current-app schema/RPC/Storage migration set with tests, not a patch copied from the legacy model.

No database or application files were modified during this inspection.
