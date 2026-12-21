# Participant counter consistency — confirmed defect and candidate patch

Date: 2026-12-21
Source files inspected: `01_schema_tables.sql`, `05_business_functions.sql`, `06_triggers.sql`.

## Confirmed source mismatch
1. `activities.participants_count` is a non-null integer used by activity enrollment capacity checks.
2. `activity_participants.status` includes `active`.
3. `submit_activity_enrollment` and `review_activity_enrollment` read `participants_count` to decide whether capacity is available.
4. `review_activity_enrollment` inserts or reactivates an `activity_participants` row with status `active`.
5. The supplied `06_triggers.sql` defines only the generic `updated_at` trigger. It does not update `participants_count`.

Therefore, based on the supplied SQL alone, the participant counter can become stale after enrollment approval, reactivation, status change, or participant deletion. A stale low count can undermine capacity checks; a stale high count can block valid enrollments.

## Candidate patch published
`patches/10_activity_participant_count_sync.sql` was added to this repository. It:
- Reconciles existing counters from active participant rows.
- Installs an AFTER trigger for INSERT, DELETE, and changes to `activity_id` or `status`.
- Applies atomic deltas to the affected activity row.
- Revokes client EXECUTE privileges on the trigger function.
- Uses explicit table locks so the initial reconciliation and trigger installation share one consistent maintenance window.

## Required validation before approval
- Confirm every trusted writer uses a compatible lock order (activity row/table before participant writes); inspect the full application and any service-role jobs.
- Run this patch on a staging copy, not production.
- Test insert-active, insert-non-active, active-to-withdrawn, withdrawn-to-active, activity reassignment, delete-active, and delete-non-active.
- Run concurrent enrollment approvals near capacity and verify the counter never diverges from active participant rows.
- Verify rollback behavior and maintenance-window impact.

## Status
<badge>Candidate patch — not executed</badge>

The SQL file is published for review only. No database has been changed, and the patch is not yet approved for production.
