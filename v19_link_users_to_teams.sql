-- MIGRATION: LINK USERS TO TEAMS
-- 1. Add user_id to team_members to link real users (profiles)
ALTER TABLE public.team_members
ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES public.profiles(id);

-- 2. Index for performance
CREATE INDEX IF NOT EXISTS idx_team_members_user_id ON public.team_members(user_id);

-- 3. Update Policies to ensure Users can see their own Team Memberships
-- (Already covered by "View Team Members Policy" in v15 via team_id, but let's ensure they can see rows where they are the user)
-- v15 Policy: "View Team Members Policy" using EXISTS team...
-- We might want: "Users can see their own membership rows regardless of team visibility?" -> No, team visibility drives it.
-- We are good with v15 policies for now.
