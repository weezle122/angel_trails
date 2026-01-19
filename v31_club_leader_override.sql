-- MIGRATION V31: CLUB LEADER OVERRIDE
-- Goal: Allow 'club_leader' to see ALL routines in their club, ignoring strict team checks.

DROP POLICY IF EXISTS "Strict Routine Access" ON public.routines;

CREATE POLICY "Strict Routine Access" ON public.routines
FOR SELECT
USING (
    -- 1. SUPER ADMIN (Global)
    (SELECT public.is_super_admin())
    
    OR
    
    (
        -- 2. CLUB LEADER OVERRIDE (Same Club Scope)
        (
            -- Check if user is a club leader
            EXISTS (
                SELECT 1 FROM public.profiles 
                WHERE id = auth.uid() 
                AND role = 'club_leader'
                AND (
                    -- And the routine owner is in the same club
                    club_id = (SELECT club_id FROM public.profiles WHERE id = routines.owner_id)
                )
            )
        )
        
        OR
        
        -- 3. STANDARD USER (Strict Team Context)
        (
            -- A. OWNER ACCESS
            (
                auth.uid() = owner_id
                AND (
                    routines.team_id IS NULL -- Personal
                    OR
                    EXISTS ( -- Must be in team
                        SELECT 1 FROM public.team_members tm 
                        WHERE tm.team_id = routines.team_id 
                        AND tm.user_id = auth.uid()
                    )
                )
            )
            
            OR
            
            -- B. SHARED TEAM ACCESS
            (
                is_shared = true
                AND routines.team_id IS NOT NULL
                AND 
                -- Viewer in Team
                EXISTS (
                    SELECT 1 FROM public.team_members tm 
                    WHERE tm.team_id = routines.team_id 
                    AND tm.user_id = auth.uid()
                )
                AND
                -- Viewer has Permission
                EXISTS (
                    SELECT 1 FROM public.role_permissions rp
                    JOIN public.profiles p ON p.role = rp.role
                    WHERE p.id = auth.uid()
                    AND (rp.permissions->>'view_shared_routines')::boolean = true
                )
            )
        )
    )
);

NOTIFY pgrst, 'reload schema';
