-- MIGRATION V25: FIX ORPHANED ROUTINES
-- Goal: Ensure all existing routines have a team_id if their owner belongs to a team.
-- This is critical for the "Strict Routine Visibility" policy to filter them correctly.

UPDATE public.routines r
SET team_id = tm.team_id
FROM public.team_members tm
WHERE r.owner_id = tm.user_id
AND r.team_id IS NULL;

-- Optional: If an owner is in multiple teams (which shouldn't happen with current UI but possible in DB), 
-- this picks one arbitrarily (Postgres behavior for UPDATE ... FROM). 
-- Given the constraint is 1 team per user in UI, this is safe.
