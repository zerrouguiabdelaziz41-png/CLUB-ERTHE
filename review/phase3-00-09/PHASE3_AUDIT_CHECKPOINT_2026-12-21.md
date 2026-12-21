# Phase 3 (SQL 00–09) — Audit checkpoint (corrected)

Date: 2026-12-21
Repository: `zerrouguiabdelaziz41-png/CLUB-ERTHE`
Branch: `main`

## Source inspected
The uploaded `Erth_Club_corrected_phase3_00_09.zip` was reopened and the actual SQL source files were inspected. It contains SQL files 00–09 and `REVIEW_REPORT_FULL.md`.

## Correction to the previous checkpoint
The previous checkpoint incorrectly stated that `06_triggers.sql` defines `public.erth_sync_activity_participant_count()` and installs `trg_activity_participants_count`. That statement was wrong and is withdrawn.

The actual `06_triggers.sql` in the uploaded ZIP:
- Defines only `public.erth_set_updated_at()`.
- Dynamically attaches that trigger to a whitelist of tables when an `updated_at` column exists.
- Revokes client execution on the trigger function.
- Does NOT define a participant-count synchronization function or trigger.
- Explicitly says business triggers are deferred pending confirmed schema and RPC contracts.

Therefore, participant count consistency is not implemented by this trigger file and must not be assumed.

## Verified static inventory
- `03_security_helpers.sql`: 8 helper function definitions; all are SECURITY DEFINER; no explicit GRANT/REVOKE statements are present in this file.
- `04_rls_policies.sql`: 38 policies across the expected 17 tables; all 38 are FOR SELECT. No INSERT, UPDATE, or DELETE policies are defined.
- `05_business_functions.sql`: 8 RPC function definitions; SECURITY DEFINER appears in the function bodies; no explicit GRANT/REVOKE statements are present in this file.
- `06_triggers.sql`: one trigger function definition and one trigger-creation block (the updated_at triggers are created dynamically).
- `07_storage_policies.sql`: creates no Storage bucket or `storage.objects` policy; it is a design draft only.
- `08_security_tests.sql` and `09_final_audit.sql`: read-only catalog/inventory queries and manual acceptance guidance.

## Confirmed blockers
1. No explicit EXECUTE privilege matrix is supplied for the SECURITY DEFINER helpers and RPCs.
2. The 38 SELECT policies do not provide write access. All write workflows therefore depend on correctly granted and validated RPCs; the current source does not define the full application RPC catalogue.
3. Storage bucket names, object path conventions, ownership rules, and upload flows are not confirmed. Storage policies must not be guessed.
4. Sensitive profile fields need an explicit read contract before column grants, views, or RPCs are designed.
5. The preflight file contains expected Supabase project reference `tsuqevlgkbvheenauplv`; confirm it against the intended project before any execution.
6. Existing rows must be audited before validating any NOT VALID constraints in file 02.
7. Participant-count consistency and other business triggers remain unimplemented in this trigger file and need an approved design.

## Safety status
Static source inspection only. No SQL was executed against Supabase or PostgreSQL. No live data, JWT role sessions, concurrency behavior, or Storage access was tested. This checkpoint is not a production migration and is not approval to execute the SQL bundle.

## Next implementation sequence
1. Define the RPC and role privilege matrix from the actual app workflows.
2. Add explicit, least-privilege EXECUTE grants/revokes after validating each function signature and caller role.
3. Define safe read interfaces for sensitive profile data.
4. Implement business triggers only after matching them to the final schema and RPC transaction model.
5. Complete Storage only after verifying the actual app's bucket and object-path contract.
6. Add repeatable static checks and staging JWT tests before any production approval.
