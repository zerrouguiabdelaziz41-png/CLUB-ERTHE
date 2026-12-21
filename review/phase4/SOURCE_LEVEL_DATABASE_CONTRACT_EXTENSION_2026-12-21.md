# Source-level database contract extension — 2026-12-21

Repository: `zerrouguiabdelaziz41-png/CLUB-ERTHE`
Branch: `main`
Scope: read-only inspection of the current application source. This report is not a database migration and does not authorize schema changes.

## 1. RPC contracts observed at call sites

The following argument names are passed by the current frontend. The current source contains 17 distinct RPC names (including the public verification RPC below). Return descriptions are limited to what the frontend actually consumes; database return types still need confirmation from authoritative SQL definitions or a reviewed design.

| RPC | Arguments | Observed frontend return use |
|---|---|---|
| `get_public_registration_counts` | `p_activity_ids`, `p_event_ids` | Array of rows with `kind`, `entity_id`, `registration_count`; count is converted to Number. |
| `get_my_news_submissions` | none | Array of rows with `id`, `title`, `status`, `created_at`, `review_notes`. |
| `register_guest_for_activity` | `p_activity_id`, `p_full_name`, `p_phone`, `p_email`, `p_age`, `p_gender`, `p_education_stage`, `p_interests`, `p_notes` | Scalar result converted to String and used as registration id. |
| `register_for_activity` | `p_activity_id`, `p_applicant_age`, `p_applicant_gender`, `p_applicant_email`, `p_education_stage`, `p_interests`, `p_notes` | Data is not consumed; error is checked. |
| `issue_activity_certificate` | `p_registration_id` | Object with `certificate_number`, `issued_at`, `recipient_name`, `activity_title`, optional `activity_date`. |
| `review_activity_registration` | `p_registration_id`, `p_status` | Data not consumed; error is checked. Status sent as `approved` or `rejected`. |
| `review_event_registration` | `p_registration_id`, `p_status` | Data not consumed; error is checked. Status sent as `approved` or `rejected`. |
| `review_membership_request` | `p_request_id`, `p_status` | Data not consumed; error is checked. |
| `set_member_membership_status` | `p_profile_id`, `p_status` | Data not consumed; status is `approved` or `suspended`. |
| `review_organizer_request` | `p_request_id`, `p_status` | Data not consumed; error is checked. |
| `register_for_event` | `p_event_id` | Data not consumed; error is checked. |
| `cancel_event_registration` | `p_event_id` | Data not consumed; error is checked. |
| `cancel_activity_registration` | `p_activity_id` | Data not consumed; error is checked. |
| `admin_list_membership_cards` | none | Array of rows: `profile_id`, `full_name`, `membership_number`, `membership_status`, `token_issued_at`, `token_expires_at`, `token_revoked_at`, `last_action_at`, `last_note`. |
| `get_my_membership_card_token` | none | Scalar string token; frontend builds `/verify-membership?token=...`. |
| `verify_membership_card` | `p_token` | JSON/object consumed as `valid`, optional `name`, `membership_number`, `status`, `issued_at`, `expires_at`, `message`. Public verification page only displays name, membership number, issue date and expiry when `valid` is true. |
| `admin_revoke_membership_card_token` | `p_profile_id`, `p_note` | Call exists in AccountPage; returned data is not used and errors are checked. |

## 2. Membership-card verification details

- The public route `/verify-membership?token=...` calls `verify_membership_card(p_token)` without requiring the member to sign in.
- The frontend expects a result object with `valid` and optional `name`, `membership_number`, `status`, `issued_at`, `expires_at`, and `message`. The UI exposes only the name, membership number, issue date, and expiry for a valid result.
- The admin registry consumes issued/expiry/revocation timestamps and last-action notes. Revocation accepts `p_profile_id` and `p_note`.
- The token must be high-entropy, non-guessable, revocable, expiry-checked, and stored in a way that does not expose the raw token to the admin listing. Public verification must return only the minimum display fields and must not reveal private profile data.

## 3. Additional table-level contract details

### Authentication and profiles
- The client uses Supabase Auth: `signUp`, `signInWithPassword`, `getSession`, `getUser`, `onAuthStateChange`, `signOut`, and `updateUser({ email })`.
- Sign-up sends Auth user metadata keys: `full_name`, `phone`, `interests`, `applicant_age`, `applicant_bio`, `motivation`. The application expects a profile row to exist after sign-up, so the Auth-to-profile trigger/flow is a required dependency to verify.
- The profile is read with `id`, `full_name`, `phone`, `bio`, `avatar_url`, `membership_status`, `membership_number`, `created_at`; App additionally reads `membership_approved_at` from approved membership request `reviewed_at`.
- Profile writes include `full_name`, `phone`, `bio`, and `avatar_url`. Email changes go through Supabase Auth, not a direct profiles email update.
- Membership request insert includes `profile_id`, `motivation`, `applicant_email`, `applicant_phone`, `applicant_age`, `applicant_gender`, `applicant_bio`, `status`.

### Activities and registrations
- Activity writes include `title`, `description`, `content_type`, `category`, `location`, `starts_at`, `ends_at`, `cover_image_url`, `capacity`, `age_group`, `supervisor_name`, `supervisor_id`, `status`, `created_by`, and review/update timestamps and reviewer id.
- Registration reads expect `id`, `activity_id`, `profile_id`, `status`, `registered_at`, `applicant_name`, `applicant_phone`, `applicant_age`, `applicant_gender`, `applicant_email`, `education_stage`, `interests`, `notes`, plus joined activity title and profile name/phone/avatar.
- The application recognizes registration states including `pending`, `waitlisted`, `registered`, `attended`, `rejected`, and `cancelled`. Do not reduce this to only pending/approved/rejected without changing the application.
- Guest activity registration is supported through its dedicated RPC; authenticated registration is also performed through an RPC.

### Events and event registrations
- Event creation/update writes: `title`, `description`, `category`, `location`, `starts_at`, `ends_at`, `capacity`, `age_group`, `supervisor_name`, `cover_image_url`, `status`, `created_by`, `updated_at`.
- Event queries use `select('*')`; the complete event row shape must be confirmed before final DDL.
- Event registration reads include `id`, `event_id`, `profile_id`, `status`, `registered_at`, `full_name`, `phone`, `email`, and joined event/profile names and profile phone.
- Event registration states used by the frontend include `pending`, `registered`, `attended`, `rejected`, and `cancelled`.

### News and editorial workflow
- News fields read/written include `id`, `title`, `excerpt`, `content`, `cover_image_url`, `status`, `created_by`, `published_at`, `created_at`, `updated_at`, `category`, `location`, `news_date`, `reviewed_by`, `reviewed_at`.
- Status values observed include `pending`, `published`, and `rejected`.
- `get_my_news_submissions` additionally exposes `review_notes`; the backing column or computed return must be designed accordingly.

### Governance and responsibilities
- `responsibilities` fields: `id`, `code`, `name`, `description`, `permissions`, `is_active`.
- `profile_responsibilities` fields: `id`, `profile_id`, `responsibility_id`, `assigned_at`, `ends_at`, `assigned_by`.
- Joins explicitly rely on FK relationship names including `profile_responsibilities_profile_id_fkey`; membership and organizer joins rely on `membership_requests_profile_id_fkey` and `organizer_requests_profile_id_fkey`.
- Permission codes used include `manage_content`, `review_content`, `submit_content`, `manage_activities`, `review_activities`, `submit_activity`, and `manage_governance`; `activity_organizer`, `club_director`, and `admin_member` responsibility codes are referenced.

### Contact and notifications
- Contact insert: `id`, nullable `profile_id`, `name`, `email`, `subject`, `message`, `created_at`; status values used are `new`, `in_progress`, `resolved`.
- Notifications are read as `id`, `title`, `message`, `link`, `read_at`, `created_at`; realtime listens for INSERT on public.notifications filtered by `profile_id=eq.<userId>`. The client read query does not add an explicit profile filter, so row isolation must be guaranteed by RLS.

### Storage
- Bucket: `club-media`; frontend uses `getPublicUrl`.
- Object paths: `<userId>/news/<uuid>.<ext>`, `<userId>/activities/<uuid>.<ext>`, `<userId>/events/<uuid>.<ext>`, `<userId>/homepage/<uuid>.<ext>`, `<userId>/gallery/<uuid>.<ext>`, and `<userId>/avatars/<uuid>.<ext>`.
- Accepted MIME types: `image/jpeg`, `image/png`, `image/webp`; maximum file size checked by frontend: 5 MiB; uploads use `upsert: false`, `cacheControl: 3600`.
- Storage policies must enforce ownership of the first path segment and must separately define public read behavior consistent with public URLs. The frontend checks alone are not a security boundary.

## 4. Security and implementation implications

1. RLS is essential on every exposed public table. The notifications query relies on RLS to prevent cross-account disclosure.
2. The frontend checks permissions before many writes, but these checks are not authoritative. RLS and RPC authorization must independently enforce the permission model.
3. Do not trust user-editable Auth user metadata for authorization. Store role/permission authority in database-managed records.
4. RPC execution grants and SECURITY DEFINER behavior require explicit review. Do not make privileged functions callable by anon/public merely because the browser calls them.
5. Storage ownership policies must match the exact object path convention.
6. Profile, request, registration, and membership-card token lifecycle rules need explicit constraints and transaction-safe RPC logic.
7. `events.select('*')` and the exact database types/nullability are not fully established by this report.

## 5. Remaining work before a migration can be authored safely

- Inspect all event and membership-card verification paths and establish complete return/column contracts.
- Establish exact data types, nullability, defaults, unique constraints, foreign keys, delete behavior, and indexes.
- Verify Auth trigger behavior and profile bootstrap, including sign-up metadata handling.
- Specify and review RLS policies and function grants for each operation.
- Specify Storage bucket configuration and object policies.
- Validate all 16 RPC signatures, return types, authorization checks, and transaction semantics against one reviewed schema.
- Only then author versioned migrations and test them on STAGING. Production remains out of scope until a separate explicit deployment approval.

## 6. Staging check (read-only)

On 2026-12-21, the linked `CLUB-ERTHE-STAGING` project was checked again:
- `public` tables returned: none.
- recorded migrations returned: none.
- No SQL mutation was executed as part of this inspection.

This is a source-contract report, not a claim that the project is production-ready or that a database migration has been applied.
