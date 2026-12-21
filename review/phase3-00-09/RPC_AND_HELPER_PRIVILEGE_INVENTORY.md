# RPC and helper function inventory — Phase 3

Date: 2026-12-21
Source files: `03_security_helpers.sql`, `05_business_functions.sql`.

## Authorization helper functions

| Function | Signature |
|---|---|
| `is_current_user_active` | `() -> boolean` |
| `has_app_role` | `(p_role text) -> boolean` |
| `is_active_admin` | `() -> boolean` |
| `is_active_organizer` | `() -> boolean` |
| `can_manage_activity` | `(p_activity_id uuid) -> boolean` |
| `is_activity_organizer` | `(p_activity_id uuid) -> boolean` |
| `is_active_activity_participant` | `(p_activity_id uuid) -> boolean` |
| `can_read_notification` | `(p_notification_id uuid) -> boolean` |

Static inspection shows these 8 helper functions are SECURITY DEFINER and set an empty search_path. The file contains no explicit function GRANT/REVOKE statements. Ownership and EXECUTE grants are explicitly deferred in the file comments.

## Business RPC functions

| Function | Signature | Caller validation visible in body |
|---|---|---|
| `submit_membership_application` | `(p_submitted_data jsonb)` | Requires authenticated active profile |
| `approve_membership_application` | `(p_application_id uuid, p_membership_number text)` | Active admin |
| `reject_membership_application` | `(p_application_id uuid, p_reason text)` | Active admin |
| `submit_activity_enrollment` | `(p_activity_id uuid, p_application_data jsonb default '{}')` | Active authenticated profile |
| `review_activity_enrollment` | `(p_request_id uuid, p_decision text, p_review_note text default null)` | Requires activity management scope |
| `withdraw_activity_enrollment` | `(p_request_id uuid, p_reason text default null)` | Active user; updates only caller's pending request |
| `register_for_event` | `(p_event_id uuid)` | Active authenticated profile |
| `cancel_event_registration` | `(p_event_id uuid, p_reason text default null)` | Active authenticated profile; body scopes cancellation to caller |
| `create_workflow_request` | `(p_request_type text, p_activity_id uuid default null, p_request_data jsonb default '{}')` | Authenticated active profile |

Static inspection shows all 9 RPCs are SECURITY DEFINER and use an empty search_path. No explicit GRANT/REVOKE statements are present in this file.

## Privilege work that remains blocked

Do not solve this by granting EXECUTE on every function to `authenticated` or `PUBLIC`. The safe privilege plan must be function-specific:
- Authenticated members need only their permitted self-service RPCs.
- Admin-only functions must not be executable by ordinary members.
- Organizer-scoped review functions must still enforce activity ownership inside the function (the function body does this for enrollment review).
- RLS helper functions used inside policy expressions need EXECUTE rights for the applicable roles, but their grants should be explicit and narrowly scoped.
- Trigger-only functions should not be exposed as client RPCs.
- Default function privileges for future functions should be reviewed so newly created SECURITY DEFINER functions do not accidentally become broadly executable.

## Verification required before writing GRANT/REVOKE SQL

1. Confirm whether the frontend calls these functions directly through Supabase RPC and which roles call each one.
2. Confirm whether trusted server-side operations use `service_role` or a separate database role.
3. Inspect the complete application for calls to all 9 RPC names and any additional RPCs.
4. Test positive and negative authorization cases using real JWT sessions in staging.
5. Query `pg_proc.proacl` after deployment to verify effective EXECUTE privileges.

## Safety status
This is a source-derived inventory, not a grant migration. No database permissions were changed and no SQL was executed.
