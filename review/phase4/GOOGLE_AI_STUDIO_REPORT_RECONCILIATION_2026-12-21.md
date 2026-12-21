# Reconciliation of Google AI Studio Database Report with GitHub main

Date: 2026-12-21  
Repository: `zerrouguiabdelaziz41-png/CLUB-ERTHE`  
Branch inspected: `main`  
Purpose: read-only source reconciliation. No SQL was executed and no Supabase project was modified.

## Executive decision

The supplied Google AI Studio report is **not a reliable description of the currently inspected GitHub `main` branch**. Its central statement that the application makes zero Supabase calls and relies entirely on `src/services/dataService.ts` / `src/services/supabaseClient.ts` is contradicted by the current repository.

Do not generate or apply a database schema from that report as-is. Use the current `src/lib/supabase.ts`, `src/lib/clubRepository.ts`, and `src/App.tsx` as the primary contract sources, then reconcile every table, RPC, column, and return shape from those files.

## Directly verified evidence

| Source | Verified content |
|---|---|
| `src/App.tsx` | Imports `supabase` from `./lib/supabase`; uses `onAuthStateChange`, `getSession`, `signInWithPassword`, `signUp`, and `signOut`. |
| `src/App.tsx` | Performs queries against `profiles`, `profile_responsibilities`, `responsibilities`, and `membership_requests`. |
| `src/lib/supabase.ts` | Creates a Supabase client from `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`; session persistence, token refresh, and URL session detection are enabled. |
| `src/lib/clubRepository.ts` | Contains direct table queries, RPC calls, and Storage operations. |
| `src/types.ts` | Current `AccountRole` is `'member' | 'supervisor' | 'admin'`; it is not the exact role union stated in the supplied report. |
| `package.json` | Supabase JS dependency is pinned to `2.89.0`; React is `19.0.1`, Vite is `8.3.0`, Express is `4.21.2`, TypeScript is `7.0.2`. |

## Current table and bucket names extracted from clubRepository.ts

The following are literal `.from(...)` names in `src/lib/clubRepository.ts`:

- `activities`
- `activity_registrations`
- `contact_submissions`
- `event_registrations`
- `events`
- `membership_requests`
- `news`
- `organizer_requests`
- `profile_responsibilities`
- `profiles`
- `responsibilities`
- `site_settings`

Storage bucket literal:
- `club-media`

Note: the source extraction also sees `club-media` in the `.from(...)` regular expression because Storage uses `supabase.storage.from('club-media')`; it is a bucket, not a Postgres table.

## Current RPC names extracted from clubRepository.ts

- `cancel_activity_registration`
- `cancel_event_registration`
- `get_my_news_submissions`
- `get_public_registration_counts`
- `issue_activity_certificate`
- `register_for_activity`
- `register_for_event`
- `register_guest_for_activity`
- `review_activity_registration`
- `review_event_registration`
- `review_membership_request`
- `review_organizer_request`
- `set_member_membership_status`

These are the names invoked by the current repository and should be treated as the initial RPC inventory. Each argument and result contract still needs source-level extraction and verification.

## Confirmed repository method inventory

The current `clubRepository` includes methods for public loading, staff/governance loading, registrations, responsibility assignments, activity and news review, activity/event/news CRUD, image uploads, membership and organizer applications, profile/email/avatar updates, contact submissions, event registration/cancellation, and activity registration cancellation. The full method list is in `src/lib/clubRepository.ts`.

## Corrections to the supplied report

1. **Supabase usage:** the claim of zero `from/rpc/auth/storage` calls is false for the inspected `main` branch.
2. **Client path:** the active client file is `src/lib/supabase.ts`, not `src/services/supabaseClient.ts`.
3. **Repository path:** active data access is centralized in `src/lib/clubRepository.ts`; `src/services/dataService.ts` was not found at the supplied path on `main`.
4. **Authentication:** the app uses Supabase Auth. localStorage is used for UI preferences such as language/theme, not as proof that all user data and authentication are local-only.
5. **Storage:** `club-media` is explicitly used by the current repository, so the report's statement that no bucket name exists in code is incorrect for this branch.
6. **Schema proposal:** the 17-table design in the supplied report uses a different naming model (for example `club_events`, `news_articles`, `membership_applications`, `workflow_requests`). It does not match the current direct table names listed above. It must not be applied without a deliberate application migration.
7. **Roles:** the current TypeScript type includes `supervisor`; mapping it to `organizer` requires a consistent application-wide change and is not established merely by the report's recommendation.

## Still required before schema implementation

- Extract every selected/inserted/updated column from all `clubRepository` methods and all direct queries in `App.tsx` and page components.
- Capture exact RPC argument objects and result fields, including branches that consume returned data.
- Inspect all profile/responsibility role and permission paths, including any database-side authorization assumptions.
- Verify Storage upload paths, accepted MIME types, public URL use, and intended access policies.
- Check migrations and actual staging database state again immediately before implementation.
- Build a schema that matches the current application contract, or explicitly plan and implement a coordinated application refactor to the alternative 17-table design. Do not mix both models.

## Safety boundary

This reconciliation is source inspection only. No migration or SQL was run. Production was not touched. The staging schema should remain unchanged until the complete contract and security model are reviewed.
