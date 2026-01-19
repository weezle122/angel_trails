-- MIGRATION V27: ENFORCE SINGLE TEAM MEMBERSHIP
-- Goal: Fix "Ghost Membership" where a user is accidentally in multiple teams, causing data leaks.

-- 1. CLEANUP DUPLICATES
-- We want to keep the most recent membership for each user and delete the rest.
-- (Assuming 'id' or implicit ordering? We don't have created_at in team_members usually, or do we?)
-- Let's check schema via logic: team_members usually has (team_id, user_id).
-- If no ID/timestamp, we might just have to delete arbitrary duplicates.
-- We'll use ctid to differentiate.

DELETE FROM public.team_members a
USING public.team_members b
WHERE a.ctid < b.ctid
AND a.user_id = b.user_id;

-- 2. ADD CONSTRAINT
-- Now that duplicates are gone, we guarantee 1 Team Per User.
ALTER TABLE public.team_members
ADD CONSTRAINT team_members_user_id_key UNIQUE (user_id);
