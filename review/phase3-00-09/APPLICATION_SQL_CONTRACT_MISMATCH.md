# Application contract compatibility review

Date: 2026-12-21

## Scope
The older repository `zerrouguiabdelaziz41-png/ERTH-CLUB-PRODUCTION` was read as a reference only. No files or database objects in that repository were changed. The destination for all new work remains `zerrouguiabdelaziz41-png/CLUB-ERTHE`.

The application source inspected was `src/lib/clubRepository.ts`. The comparison source was the newly uploaded SQL bundle `Erth_Club_corrected_phase3_00_09.zip`.

## Confirmed contract mismatches

The application repository calls RPCs and accesses tables that are not represented by the same names in the uploaded SQL bundle.

| Application code (reference repository) | Uploaded SQL bundle |
|---|---|
| `register_for_activity(p_activity_id, ...)` | `submit_activity_enrollment(p_activity_id, p_application_data)` |
| `review_activity_registration(p_registration_id, p_status)` | `review_activity_enrollment(p_request_id, p_decision, p_review_note)` |
| `cancel_activity_registration(p_activity_id)` | `withdraw_activity_enrollment(p_request_id, p_reason)` |
| `activity_registrations` | `activity_enrollment_requests` and `activity_participants` |
| `membership_requests` | `membership_applications` |
| `review_membership_request(p_request_id, p_status)` | `approve_membership_application(p_application_id, p_membership_number)` and `reject_membership_application(p_application_id, p_reason)` |
| `organizer_requests` / `review_organizer_request` | No matching table/RPC in the 17-table draft inventory |
| `club-media` Storage bucket | The draft Storage file only proposes other private bucket names and does not define `club-media` |

The application also performs direct table operations for several workflows (for example profile updates, news creation/update, contact submissions, and registration reads). The uploaded draft instead states that all writes are expected to use validated RPCs and defines SELECT-only RLS policies. These access models are not interchangeable.

## Consequence
The uploaded SQL bundle is not a drop-in database replacement for the application currently present in the older repository. Applying it as-is could break application calls, table queries, storage uploads, and account workflows.

## Required decision before implementation
The project must choose one authoritative contract:
1. Keep the current application contract and adapt the new SQL work to the existing app schema/RPCs; or
2. Adopt the new 17-table SQL model and separately migrate/refactor the application to its new table/RPC/storage contracts.

Until this is decided, do not publish a broad GRANT/REVOKE script, rename production tables, or execute the candidate SQL against a live database.

## Status
Read-only compatibility review. The older repository was not modified. This finding is published in `CLUB-ERTHE` to prevent accidental mixing of two incompatible contracts.
