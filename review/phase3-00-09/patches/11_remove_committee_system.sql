-- Review-only patch: remove the legacy committee feature from the Erth Club database.
-- DO NOT execute on production until reviewed and tested against a staging schema.
-- The application source no longer queries these tables/RPCs.
-- This intentionally does not use CASCADE: unexpected dependencies should stop the migration safely.

begin;

-- Remove committee-only workflow RPCs and trigger functions.
drop function if exists public.request_committee_membership(uuid, text);
drop function if exists public.review_committee_application(uuid, text, text);
-- Remove committee application and membership data before their parent table.
drop table if exists public.committee_applications;
drop table if exists public.committee_members;
drop table if exists public.committees;

-- Dropping the tables removes their triggers; trigger functions can now be dropped.
drop function if exists private.notify_managers_of_committee_application();
drop function if exists private.validate_committee_member_assignment_target();

-- Keep the auth signup trigger compatible after removing applicant_committee.
-- Preserve general profile interests, age, bio and membership motivation.
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_phone text := nullif(btrim(new.raw_user_meta_data ->> 'phone'), '');
  v_name text := coalesce(
    nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(btrim(new.raw_user_meta_data ->> 'name'), ''),
    ''
  );
  v_interests text[] := case
    when jsonb_typeof(new.raw_user_meta_data -> 'interests') = 'array'
      then coalesce(
        array(select jsonb_array_elements_text(new.raw_user_meta_data -> 'interests')),
        '{}'::text[]
      )
    else '{}'::text[]
  end;
  v_age text := nullif(btrim(new.raw_user_meta_data ->> 'applicant_age'), '');
  v_bio text := nullif(btrim(new.raw_user_meta_data ->> 'applicant_bio'), '');
  v_motivation text := coalesce(
    nullif(btrim(new.raw_user_meta_data ->> 'motivation'), ''),
    'طلب عضوية تم إنشاؤه عند التسجيل في الموقع.'
  );
begin
  insert into public.profiles (id, full_name, phone, bio, interests, membership_status)
  values (new.id, v_name, v_phone, v_bio, v_interests, 'pending')
  on conflict (id) do nothing;

  insert into public.membership_requests (
    profile_id, motivation, applicant_email, applicant_phone,
    applicant_age, applicant_bio, status
  )
  values (
    new.id, left(v_motivation, 2000), lower(new.email), v_phone,
    v_age, v_bio, 'pending'
  );
  return new;
end;
$function$;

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
