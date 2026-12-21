-- 10_activity_participant_count_sync.sql
-- Erth Club — REVIEW PATCH; NOT EXECUTED.
--
-- Purpose:
-- Keep public.activities.participants_count equal to the number of
-- activity_participants rows whose status = 'active'.
--
-- Source evidence:
-- - 01_schema_tables.sql defines activities.participants_count NOT NULL DEFAULT 0.
-- - 01_schema_tables.sql defines activity_participants.status with 'active'.
-- - 05_business_functions.sql uses participants_count for capacity checks and
--   inserts/activates activity_participants during enrollment approval.
-- - 06_triggers.sql in the supplied ZIP does NOT maintain this counter.
--
-- Operational note:
-- This script takes ACCESS EXCLUSIVE locks on both tables while reconciling
-- existing counters and installing the trigger. Run only in a planned
-- maintenance window on staging first. It blocks reads/writes requiring
-- conflicting table locks until COMMIT.
--
-- This file is a candidate patch for review, not an approved production
-- migration. Validate with real concurrent enrollment tests before release.

BEGIN;

-- Drain in-flight transactions that can change activity rows/participants,
-- then prevent new changes while the baseline is reconciled.
LOCK TABLE public.activities IN ACCESS EXCLUSIVE MODE;
LOCK TABLE public.activity_participants IN ACCESS EXCLUSIVE MODE;

-- Reconcile any historical drift before delta-based trigger maintenance.
UPDATE public.activities AS a
SET participants_count = (
    SELECT pg_catalog.count(*)::integer
    FROM public.activity_participants AS ap
    WHERE ap.activity_id = a.id
      AND ap.status = 'active'
);

CREATE OR REPLACE FUNCTION public.erth_sync_activity_participant_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_old_active boolean := false;
    v_new_active boolean := false;
BEGIN
    IF TG_OP IN ('UPDATE', 'DELETE') THEN
        v_old_active := OLD.status = 'active';
    END IF;

    IF TG_OP IN ('INSERT', 'UPDATE') THEN
        v_new_active := NEW.status = 'active';
    END IF;

    IF TG_OP = 'INSERT' THEN
        IF v_new_active THEN
            UPDATE public.activities
               SET participants_count = participants_count + 1
             WHERE id = NEW.activity_id;
        END IF;
        RETURN NEW;

    ELSIF TG_OP = 'DELETE' THEN
        IF v_old_active THEN
            UPDATE public.activities
               SET participants_count = GREATEST(participants_count - 1, 0)
             WHERE id = OLD.activity_id;
        END IF;
        RETURN OLD;

    ELSE
        IF OLD.activity_id = NEW.activity_id THEN
            IF v_old_active IS DISTINCT FROM v_new_active THEN
                UPDATE public.activities
                   SET participants_count = GREATEST(
                       participants_count
                       + CASE WHEN v_new_active THEN 1 ELSE -1 END,
                       0
                   )
                 WHERE id = NEW.activity_id;
            END IF;
        ELSE
            IF v_old_active THEN
                UPDATE public.activities
                   SET participants_count = GREATEST(participants_count - 1, 0)
                 WHERE id = OLD.activity_id;
            END IF;

            IF v_new_active THEN
                UPDATE public.activities
                   SET participants_count = participants_count + 1
                 WHERE id = NEW.activity_id;
            END IF;
        END IF;
        RETURN NEW;
    END IF;
END;
$function$;

ALTER FUNCTION public.erth_sync_activity_participant_count() OWNER TO postgres;
REVOKE ALL ON FUNCTION public.erth_sync_activity_participant_count() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.erth_sync_activity_participant_count() FROM anon;
REVOKE ALL ON FUNCTION public.erth_sync_activity_participant_count() FROM authenticated;

DROP TRIGGER IF EXISTS trg_activity_participants_count
    ON public.activity_participants;

CREATE TRIGGER trg_activity_participants_count
AFTER INSERT OR UPDATE OF activity_id, status OR DELETE
ON public.activity_participants
FOR EACH ROW
EXECUTE FUNCTION public.erth_sync_activity_participant_count();

COMMIT;
