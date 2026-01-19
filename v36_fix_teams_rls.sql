-- MIGRATION V36: FIX TEAMS RLS TO RESPECT PERMISSIONS
-- Goal: Allow users with 'manage_teams' permission to edit Teams, even if they aren't the Owner or Club Leader.

-- 1. UPDATE TEAMS POLICY
DROP POLICY IF EXISTS "Manage Teams Policy" ON public.teams;

CREATE POLICY "Manage Teams Policy" ON public.teams FOR ALL
USING (
    -- A. Super Admin
    (SELECT public.is_super_admin())
    
    OR
    
    (
        -- Must be in the Same Club
        club_id = (SELECT public.get_my_club_id())
        AND
        (
            -- B. Owner
            auth.uid() = owner_id
            
            OR
            
            -- C. Club Leader (Legacy/Role Check)
            (SELECT public.is_club_leader())
            
            OR
            
            -- D. HAS PERMISSION 'manage_teams'
            EXISTS (
                SELECT 1 FROM public.role_permissions rp
                JOIN public.profiles p ON p.role = rp.role
                WHERE p.id = auth.uid()
                AND (rp.permissions->>'manage_teams')::boolean = true
            )
        )
    )
);

-- 2. UPDATE TEAM MEMBERS POLICY
-- Use the same logic: If you can manage teams, you can manage their members.
DROP POLICY IF EXISTS "Manage Team Members Policy" ON public.team_members;

CREATE POLICY "Manage Team Members Policy" ON public.team_members FOR ALL
USING (
    -- A. Super Admin
    (SELECT public.is_super_admin())
    
    OR
    
    EXISTS (
        SELECT 1 FROM public.teams 
        WHERE teams.id = team_members.team_id
        AND teams.club_id = (SELECT public.get_my_club_id())
        AND (
            -- B. Owner of the Team
            teams.owner_id = auth.uid()
            
            OR
            
            -- C. Club Leader
            (SELECT public.is_club_leader())
            
            OR
            
            -- D. HAS PERMISSION 'manage_teams'
            EXISTS (
                SELECT 1 FROM public.role_permissions rp
                JOIN public.profiles p ON p.role = rp.role
                WHERE p.id = auth.uid()
                AND (rp.permissions->>'manage_teams')::boolean = true
            )
        )
    )
);

NOTIFY pgrst, 'reload schema';
