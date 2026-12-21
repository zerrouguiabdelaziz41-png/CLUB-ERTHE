# Erth Club SQL review package — Phase 3 (00–09)

**Status: REVIEW ONLY — NOT APPROVED FOR PRODUCTION**

This directory preserves the uploaded review bundle for inspection and continued correction. It is not a Supabase migration sequence and must not be run as a batch.

Reasons:
- The supplied review report identifies incomplete business RPC coverage and unfinished grants/ACL decisions.
- Storage bucket policies are intentionally not implemented because bucket names and ownership rules are unconfirmed.
- The preflight script contains a project-specific reference that must be verified before use.
- SQL was statically inspected only; it was not executed against PostgreSQL or Supabase, and live data/RLS behavior was not tested.

Do not move these files into `supabase/migrations/` or run them against production until the missing work and staged tests are completed.

The original uploaded review report is included as `REVIEW_REPORT_FULL.md`.
