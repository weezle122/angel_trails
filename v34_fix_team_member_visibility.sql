-- MIGRATION V34: FIX TEAM MEMBER VISIBILITY
-- Goal: Ensure users can "see themselves" in the team_members table.
-- If they can't see these rows, the "Strict Routine Access" policy fails when check user's team.

-- 1. Enable RLS on team_members (if not already)
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;

-- 2. Drop potentially restrictive policies
DROP POLICY IF EXISTS "Users can view their own team membership" ON public.team_members;
DROP POLICY IF EXISTS "View Team Members" ON public.team_members;

-- 3. Create Permissive "See Self" Policy
CREATE POLICY "Users can view their own team membership" ON public.team_members
FOR SELECT
USING (
    -- Users can always see which team they are in
    user_id = auth.uid()
    
    OR 
    
    -- Super Admins and Club Leaders/Trainers need wider access to manage, 
    -- but for now, let's just ensure SELF works for the Parent issue.
    (SELECT public.is_super_admin())
);

-- 4. Grant access to other roles explicitly if needed?
-- Usually "user_id = auth.uid()" is enough for the Routine check.

NOTIFY pgrst, 'reload schema';
