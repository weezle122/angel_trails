-- MIGRATION V29: PREVENT GLOBAL NULL SHARING
-- Goal: Fix the "Storm Cheerleading" leak by enforcing that Shared Routines MUST have a Team ID.
-- If a routine has team_id IS NULL, it is strictly Private (Owner Only), regardless of is_shared flag.

DROP POLICY IF EXISTS "Strict Routine Access" ON public.routines;

CREATE POLICY "Strict Routine Access" ON public.routines
FOR SELECT
USING (
    -- SUPER ADMIN OVERRIDE
    (SELECT public.is_super_admin())
    
    OR
    
    (
        -- 1. OWNER ACCESS
        (
            auth.uid() = owner_id
            AND (
                -- Personal Routine (No Team) -> Visible to Owner
                routines.team_id IS NULL
                OR
                -- Team Routine -> Owner must STILL be in the team to see it (Strict Context)
                EXISTS (
                    SELECT 1 FROM public.team_members tm 
                    WHERE tm.team_id = routines.team_id 
                    AND tm.user_id = auth.uid()
                )
            )
        )
        
        OR
        
        -- 2. SHARED ACCESS (Strictly Team Based)
        (
            is_shared = true
            AND routines.team_id IS NOT NULL -- << THE FIX: No "Null Team" Sharing
            AND 
            -- Viewer must be in the SAME Team
            EXISTS (
                SELECT 1 FROM public.team_members tm 
                WHERE tm.team_id = routines.team_id 
                AND tm.user_id = auth.uid()
            )
            AND
            -- Viewer must have permission
            EXISTS (
                SELECT 1 FROM public.role_permissions rp
                JOIN public.profiles p ON p.role = rp.role
                WHERE p.id = auth.uid()
                AND (rp.permissions->>'view_shared_routines')::boolean = true
            )
        )
    )
);

NOTIFY pgrst, 'reload schema';
