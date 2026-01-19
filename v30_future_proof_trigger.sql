-- MIGRATION V30: FUTURE PROOF TRIGGER
-- Goal: Ensure every NEW routine is automatically assigned to the creator's current team.
-- This protects against UI bugs or human error and ensures isolation works immediately for new Clubs.

CREATE OR REPLACE FUNCTION public.auto_assign_team_id()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Only auto-assign if team_id is not already provided
    IF NEW.team_id IS NULL THEN
        -- Find the user's current team
        SELECT team_id INTO NEW.team_id
        FROM public.team_members
        WHERE user_id = NEW.owner_id
        -- In case of duplicates (which v27 fixes, but for safety), limit 1
        LIMIT 1;
    END IF;
    RETURN NEW;
END;
$$;

-- Drop existing trigger if it exists (to allow re-run)
DROP TRIGGER IF EXISTS on_routine_created_assign_team ON public.routines;

CREATE TRIGGER on_routine_created_assign_team
BEFORE INSERT ON public.routines
FOR EACH ROW
EXECUTE PROCEDURE public.auto_assign_team_id();
