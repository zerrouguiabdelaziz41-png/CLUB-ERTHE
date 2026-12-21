# Phase 3 compatibility matrix — application vs SQL draft

Audit date: 2026-12-21  
Reference application: `ERTH-CLUB-PRODUCTION` (read-only)  
Target repository: `CLUB-ERTHE`  
Status: review artifact only; no executable migration is approved.

## Executive decision

**Do not deploy the Phase 3 SQL bundle to the current application's Supabase project.** The bundle is a different database/application model, not a drop-in upgrade. The current client makes direct PostgREST reads and writes against legacy object names, while the draft defines a new normalized workflow and SELECT-only RLS policies. Deploying it as-is would leave multiple screens and workflows broken, and could remove or bypass expected access paths.

## Object compatibility matrix

| Current application object | Phase 3 draft object | Compatibility | Required decision |
|---|---|---|---|
| `profiles` | `profiles` | Partial | Compare every selected/updated column and role/status semantics; do not replace current profile contract. |
| `membership_requests` | `membership_applications` | Incompatible names and workflow | Preserve legacy API through compatibility view/RPC or adapt schema with explicit migration. |
| `activities` | `activities` | Partial | Draft uses `organizer_id`; app reads/writes `created_by`, `supervisor_id`, `age_group`, `content_type`, review metadata and timestamps. Column-by-column mapping required. |
| `activity_registrations` | `activity_enrollment_requests` + `activity_participants` | Incompatible model | Define one authoritative registration lifecycle and a safe compatibility layer; preserve pending-capacity reservation semantics. |
| `events` | `club_events` | Incompatible name and fields | Preserve `events` API or provide a verified compatibility layer; map dates/capacity/counts. |
| `event_registrations` | `event_registrations` | Partial | Draft references `event_id`; app reads counts and calls register/cancel RPCs. Verify status and capacity semantics. |
| `news` | `news_articles` | Incompatible name and fields | Preserve current content CRUD and moderation contract or provide compatible views/RPCs. |
| `organizer_requests` | No equivalent | Missing | Add a secure organizer request workflow compatible with current app. |
| `responsibilities` | No equivalent | Missing | Add reference table and permissions model required by current app. |
| `profile_responsibilities` | No equivalent | Missing | Add assignment history, expiry, and authorization checks. |
| `committees` | No equivalent | Missing | Add committee administration contract. |
| `committee_members` | No equivalent | Missing | Add membership assignment/history contract. |
| `committee_applications` | No equivalent | Missing | Add committee application and review workflow. |
| `contact_submissions` | `contact_submissions` | Incompatible columns | App inserts `name`, `email`, `phone`, `subject`, `message`, `profile_id`; draft uses sender-prefixed fields and `message_body`. |
| `site_settings` | `site_settings` | Incompatible shape | App expects key/value rows and upserts by `key`; draft defines published/draft document fields. |
| Storage bucket `club-media` | No bucket created | Missing | Existing app uploads and exposes public URLs from this bucket; draft intentionally creates no bucket/policies. Verify deployed bucket and exact path rules. |

## RPC compatibility matrix

The application calls the following names/signatures, but the draft does not provide compatible definitions for them:

- `get_public_registration_counts(p_activity_ids, p_event_ids)`
- `get_my_news_submissions()`
- `register_guest_for_activity(p_activity_id, p_full_name, p_phone, p_email, p_age, p_gender, p_education_stage, p_interests, p_notes)`
- `register_for_activity(p_activity_id, p_applicant_age, p_applicant_gender, p_applicant_email, p_education_stage, p_interests, p_notes)`
- `review_activity_registration(p_registration_id, p_status)`
- `cancel_activity_registration(p_activity_id)`
- `issue_activity_certificate(p_registration_id)`
- `review_event_registration(p_registration_id, p_status)`
- `register_for_event(p_event_id)`
- `cancel_event_registration(p_event_id)`
- `review_membership_request(p_request_id, p_status)`
- `set_member_membership_status(p_profile_id, p_status)`
- `review_organizer_request(p_request_id, p_status)`
- `request_committee_membership(p_committee_id, p_motivation)`
- `review_committee_application(p_request_id, p_status, p_admin_notes)`

The draft defines a different family of membership/activity RPCs. It does define `register_for_event(p_event_id)` and `cancel_event_registration(p_event_id, p_reason)`, but the latter's additional optional argument is not a blocker by itself; deployed function overloads and caller behavior must still be checked. No broad EXECUTE grants should be added.

## RLS and direct-write blocker

The reviewed draft contains 38 SELECT policies only. The current app directly performs INSERT/UPDATE/DELETE/UPSERT operations on profiles, site settings, activities, events, news, membership requests, organizer requests, contact submissions, committee memberships, and profile responsibility assignments. A SELECT-only policy set is not a complete permission model for these calls.

Before authoring policies, classify every direct write by role and field, then implement least-privilege INSERT/UPDATE/DELETE policies or move the write behind an authorization-checked RPC. Do not grant broad table writes to authenticated users as a shortcut.

## Capacity and registration safety

The current reference app repository contains migrations for:
- event registration capacity enforcement;
- pending activity registration capacity reservation;
- serialization of capacity-affecting mutations;
- guest registration capacity and validation;
- cancellation of only the selected registration.

Any compatibility implementation must retain the concurrency guarantees and historical status behavior. A simple count check in the client is not sufficient.

## Safe implementation sequence

1. Inspect the exact live migration history and deployed schema in a non-production/staging Supabase project.
2. Reconcile all table columns, enum/status values, foreign keys, unique constraints, triggers, indexes, and function return types against the current application.
3. Design compatibility views/functions or adapt the draft schema while keeping the current application contract stable.
4. Restore missing organizer, committee, responsibility, and content workflows.
5. Implement least-privilege RLS for every direct client operation, plus explicit function EXECUTE grants/revokes.
6. Verify `club-media` bucket configuration and policies against actual upload paths and visibility.
7. Test anonymous, member, organizer, committee manager, and admin flows with real JWT claims in staging.
8. Only then produce a numbered, reversible migration set for production.

## What is intentionally not done

- No draft SQL was modified into an executable migration.
- No production SQL was run.
- No bucket or Storage policy was changed.
- No RLS policy or function grant was loosened.
- No changes were made to the reference application repository.

This is deliberate: without the deployed schema and migration history, generating a migration that claims to preserve the current app would be unsafe.
