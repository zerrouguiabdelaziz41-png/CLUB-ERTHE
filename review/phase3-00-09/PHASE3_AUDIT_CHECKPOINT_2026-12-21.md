# Phase 3 (SQL 00–09) — Incremental audit checkpoint

Date: 2026-12-21
Repository: `zerrouguiabdelaziz41-png/CLUB-ERTHE`
Branch: `main`

## Scope inspected
The uploaded `Erth_Club_corrected_phase3_00_09.zip` was inspected as a review source. It contains SQL files 00–09 and `REVIEW_REPORT_FULL.md`.

## Confirmed correction to the supplied review report
The report's section saying that file 06 only installs updated_at triggers is stale/inaccurate for this ZIP. The actual `06_triggers.sql` also defines `public.erth_sync_activity_participant_count()` and installs `trg_activity_participants_count` on `public.activity_participants`. It applies atomic counter deltas for INSERT, DELETE, status changes, and activity_id changes. The report later describes this addition correctly, so the earlier statement must be reconciled in the next report revision.

## Current verified inventory
- `03_security_helpers.sql`: 8 function definitions.
- `04_rls_policies.sql`: 38 policy definitions.
- `05_business_functions.sql`: 9 function definitions.
- `06_triggers.sql`: 2 function definitions and 2 trigger definitions (one updated_at trigger installer block plus the participant counter trigger; updated_at triggers are created dynamically).
- `07_storage_policies.sql`: intentionally creates no Storage bucket or object policy.
- `08_security_tests.sql` and `09_final_audit.sql`: catalog/read-only review scripts.

## Blocking items still not safe to guess
1. Storage bucket identifiers, object path convention, ownership rules, and upload flows are not specified. No Storage policies are added until these are confirmed.
2. The SQL privilege matrix (table/column/function GRANT and REVOKE) must be designed against the actual application access patterns. RLS policies alone do not grant SQL privileges.
3. Sensitive profile fields need an explicit read contract before column grants, views, or RPCs are designed.
4. Missing business workflows/RPCs listed in the supplied review report need their application contracts and expected state transitions.
5. The preflight file contains expected Supabase project reference `tsuqevlgkbvheenauplv`; this must be confirmed against the intended Supabase project before any execution.
6. Existing rows must be audited before validating the NOT VALID report constraints in file 02.

## Safety status
Static inspection only. No SQL was executed against Supabase or PostgreSQL. No live data, JWT role sessions, concurrency behavior, or Storage access was tested. This checkpoint is documentation, not a production migration and not an approval to execute the SQL bundle.

## Next implementation sequence
1. Reconcile the stale statements in `REVIEW_REPORT_FULL.md` and add a repeatable static consistency check.
2. Map every table to its RLS policy coverage and effective SQL grants.
3. Identify function-by-function execute privileges and SECURITY DEFINER configuration.
4. Implement only those additional triggers/RPCs whose schema and application contracts are fully specified.
5. Complete Storage only after the real bucket/path contract is supplied or verified from the application repository.
