# Phase 3 — RLS coverage findings

Date: 2026-12-21
Source: uploaded `04_rls_policies.sql` in `Erth_Club_corrected_phase3_00_09.zip`.

## Static policy inventory
The file defines 38 policies across all 17 expected application tables:

| Table | SELECT policies |
|---|---:|
| profiles | 2 |
| membership_applications | 2 |
| activities | 3 |
| activity_enrollment_requests | 3 |
| activity_participants | 3 |
| workflow_requests | 3 |
| activity_reports | 2 |
| club_events | 2 |
| event_registrations | 2 |
| certificates | 3 |
| notifications | 2 |
| notification_reads | 2 |
| participant_messages | 3 |
| news_articles | 3 |
| contact_submissions | 1 |
| site_settings | 1 |
| audit_logs | 1 |
| **Total** | **38** |

## Confirmed design characteristic
All 38 policies are SELECT policies. The file intentionally defines no direct INSERT, UPDATE, or DELETE policies. Its comments state that sensitive writes are expected to use validated RPCs.

This is not automatically a defect, but it creates a strict dependency: the application must use the reviewed RPCs for every write path, and SQL EXECUTE/table privileges must be finalized consistently. Direct client writes must not be assumed to work.

## Items requiring implementation/verification
- Build a complete per-table privilege matrix for anon, authenticated, and trusted server roles.
- Verify that public SELECT policies are paired only with the minimum required SELECT grants.
- Verify helper-function EXECUTE grants used during RLS evaluation.
- Review profile column exposure; RLS does not hide email, phone, or other columns within a visible row.
- Confirm safe public read interfaces for published news and published site settings.
- Exercise positive and negative cases with real anon/member/organizer/admin JWT sessions in staging.

## Safety status
Static source inspection only. No grants were changed and no database was queried. Do not treat this inventory as proof that effective access is correct.
