# Legacy schema, RPC and security reference
**Review date:** 2026-12-21  
**Scope:** Read-only inspection of the legacy repository `ERTH-CLUB-PRODUCTION` and comparison against the reviewed SQL bundle `Erth_Club_corrected_phase3_00_09.zip`.  
**Target repository:** `CLUB-ERTHE`  
**Status:** Review artifact only. No production SQL was executed.

## 1. Confirmed legacy behavior from migration history

### 1.1 Registration capacity is a transactional invariant
The legacy migration sequence establishes the following behavior:

- Member activity registration is restricted to authenticated members whose `profiles.membership_status = 'approved'`.
- A registration is accepted only while the activity is published and has not ended.
- Activity capacity defaults to 100 when `capacity` is NULL. Pending, registered and attended rows reserve seats; the next request becomes `pending` when a seat is available, otherwise `waitlisted`.
- Event registration uses the same advisory-lock pattern with a separate lock namespace and reserves pending, registered and attended rows. A NULL event capacity means unlimited capacity.
- The capacity lock is shared by registration, approval/review, and cancellation paths. This is necessary to avoid concurrent transactions allocating the same last seat.
- Guest activity and event registration were subsequently hardened to use the same lock, normalize email/phone for duplicate detection, validate input lengths, enforce published/not-ended state, and allocate pending/waitlisted status for activities or reject a full event.
- Later cancellation logic selects and updates only the latest eligible registration row, preserving prior registration history.

Key source migrations:
- `20261213211734_20261213231500_enforce_event_registration_capacity.sql`
- `20261214104253_phase71_reserve_activity_capacity_for_pending_registrations.sql`
- `20261214104609_phase72_serialize_registration_capacity_mutations.sql`
- `20261214161834_guest_activity_registration.sql`
- `20261214174721_harden_guest_registration_capacity_and_validation.sql`
- `20261214180931_prevent_registrations_after_activity_or_event_end.sql`
- `20261214184446_bound_guest_registration_input_lengths.sql`
- `20261215103203_phase131_cancel_only_selected_registration.sql`

### 1.2 Important distinction: public count RPC versus reserved capacity
`get_public_registration_counts(uuid[], uuid[])` intentionally reports different status sets:
- Activities: `registered` and `attended`.
- Events: `pending`, `registered` and `attended`.

This is a display/count contract, not the complete capacity-reservation rule. Do not replace capacity checks with the public count RPC.

### 1.3 Registration write access is deliberately RPC-only
The legacy migration `20261214003755_phase54_remove_inactive_registration_write_policies.sql` drops direct INSERT/UPDATE policies for activity and event registrations. Registration creation, review and cancellation are intended to pass through guarded RPCs. Identity/ownership fields are protected by triggers in `20261213215042_phase46_protect_registration_identity_and_ownership.sql`.

Therefore, the earlier general finding that the frontend performs direct CRUD must not be interpreted as permission to grant direct writes to registration tables. Each table/action must be checked individually; registration writes are a special protected workflow.

### 1.4 Committee workflow
The legacy workflow includes:
- `committee_applications` with committee/profile foreign keys, motivation length validation, pending/approved/rejected states, reviewer metadata, and a partial unique index allowing only one pending application per member and committee.
- `request_committee_membership(uuid,text)`: requires an authenticated, approved member; active committee; minimum motivation length; and no active membership or duplicate pending application.
- `review_committee_application(uuid,text,text)`: governance permission required; only pending applications can be reviewed; approval rechecks member and committee eligibility, adds the committee member, updates review metadata and creates a notification.
- The notification trigger was later hardened to notify only currently approved governance managers.

Source migrations:
- `20261214175053_committee_membership_application_workflow.sql`
- `20261215103208_phase132_limit_committee_alerts_to_approved_managers.sql`

### 1.5 Storage authorization contract
The legacy `club-media` object policies use a user-first path convention: first path segment must equal the authenticated user's UUID. The second segment selects the authorization rule:
- `avatars`: profile membership status pending or approved.
- `activities`: `manage_activities` or `submit_activity`.
- `events`: `manage_activities`.
- `news`, `homepage`, `gallery`: `manage_content`.

INSERT, UPDATE (both USING and WITH CHECK), and DELETE are separately protected. A future compatibility implementation must preserve the bucket name, path convention, and current-permission revalidation. The reviewed bundle's `07_storage_policies.sql` is design notes only and is not a replacement for these deployed policies.

Source migrations:
- `20261214183127_restrict_club_media_uploads_by_folder_permission.sql`
- `20261214183503_restrict_club_media_mutations_by_folder_permission.sql`

## 2. Compatibility implications for the reviewed SQL bundle

The reviewed bundle's new model is not a drop-in replacement for the legacy application contract:

| Legacy application contract | New bundle model | Required treatment |
|---|---|---|
| `membership_requests` | `membership_applications` | Explicit view/adapter or deliberate frontend migration; preserve status and reviewer semantics. |
| `activity_registrations` | `activity_enrollment_requests` + `activity_participants` | Map request lifecycle and participant lifecycle separately; do not collapse historical statuses. |
| `events` | `club_events` | Preserve legacy columns and RPC inputs or update all callers consistently. |
| `news` | `news_articles` | Map publication, author, moderation and ownership fields. |
| `site_settings` key/value upsert | published/draft content shape | Incompatible write contract; needs a deliberate adapter. |
| `organizer_requests`, `responsibilities`, `profile_responsibilities`, `committees`, `committee_members`, `committee_applications` | No equivalent complete set in bundle | Missing workflow/data model; do not silently drop. |
| `contact_submissions` | Different columns | Explicit column mapping and RLS review required. |
| `activities` | Partial overlap | Compare every frontend-used field, especially creator/supervisor, age/content, moderation and dates. |

The frontend RPC names/signatures listed in `APP_DATABASE_CONTRACT.md` must remain callable until all application callers are migrated. A similarly named function with different parameter names, types, return type, authorization or state transitions is not compatible.

## 3. RLS and direct-write conclusions

The reviewed bundle currently defines 38 SELECT policies across 17 tables, with no corresponding INSERT/UPDATE/DELETE policies. This is not sufficient evidence that the frontend can operate. However, adding broad direct-write policies is also unsafe.

Implementation must classify each frontend operation:
1. Public read.
2. Authenticated self-read.
3. Controlled direct CRUD for content/profile/settings entities.
4. Workflow mutation that must remain behind a SECURITY DEFINER RPC (registrations, approvals, committee membership and other privileged transitions).
5. Storage object operation.

For every RPC, specify exact signature, SECURITY DEFINER status, fixed search_path, authorization check, input validation, execute grants/revokes, and transaction/locking requirements. Never grant EXECUTE to PUBLIC by default.

## 4. Required implementation sequence

1. Freeze the legacy application contract (tables, columns, RPC signatures, direct CRUD operations and storage path conventions).
2. Produce a column-level mapping for every legacy table against the new schema; identify missing fields and lossless versus lossy transformations.
3. Decide whether to preserve legacy names through compatibility views/RPC wrappers or migrate frontend callers. Do not mix both strategies without a per-object decision.
4. Reimplement and test capacity/locking invariants for member and guest activity/event registrations, including approval and selected-row cancellation.
5. Reimplement committee workflows and notifications with current role/membership checks.
6. Restore least-privilege CRUD policies for non-workflow tables only; keep registration and privileged workflow writes RPC-only.
7. Implement Storage bucket/policies separately, preserving `club-media` and the user-first folder convention.
8. Run schema-diff, function-signature, RLS role/JWT, concurrency, historical-data, and Storage-path tests against a disposable test project.
9. Only after passing those tests, prepare production migrations and a rollback plan.

## 5. Verification boundaries and outstanding work

- The migration files above were fetched from the legacy repository's current `main` tree; this is migration-history evidence, not a live database introspection.
- The new SQL bundle was reviewed as source files; it has not been applied to a database.
- No live schema, data, JWT session, concurrency behavior, or Storage bucket was tested in this review.
- No SQL was run against production and no production settings were changed.
- The next required artifact is a column-level schema map plus an RPC-by-RPC contract comparison. Executable compatibility SQL must remain blocked until that comparison and test-database validation are complete.
