-- Review-only patch: remove the legacy committee feature from the Erth Club database.
-- DO NOT execute on production until reviewed and tested against a staging schema.
-- The application source no longer queries these tables/RPCs.
-- This intentionally does not use CASCADE: unexpected dependencies should stop the migration safely.

begin;

-- Remove committee-only workflow RPCs and trigger functions.
drop function if exists public.request_committee_membership(uuid, text);
drop function if exists public.review_committee_application(uuid, text, text);
drop function if exists private.notify_managers_of_committee_application();
drop function if exists private.validate_committee_member_assignment_target();

-- Remove committee application and membership data before their parent table.
drop table if exists public.committee_applications;
drop table if exists public.committee_members;
drop table if exists public.committees;

-- This legacy field was only used to store the applicant's selected committee.
-- General member interests are not removed.
alter table if exists public.membership_requests
  drop column if exists applicant_committee;

commit;

-- Deliberately retained:
-- * public.responsibilities and public.profile_responsibilities
-- * general governance permissions and activity organizer workflows
-- * member profile interests and all non-committee notifications/history
--
-- Apply in staging first. If any DROP is blocked by a dependency, inspect that
-- dependency and decide explicitly whether it is committee-only before changing
-- this patch. Never add CASCADE merely to force the migration through.
