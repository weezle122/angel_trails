-- MIGRATION V26: STRICT TEAM OWNERSHIP
-- Goal: Enforce that users (even OWNERS) lose access to routines if they are no longer in the assigned team.

-- 1. DROP EXISTING POLICIES (Clean Slate for Routines)
DROP POLICY IF EXISTS "Owner Manage Routines" ON public.routines;  -- The unconditional V22 policy
DROP POLICY IF EXISTS "Strict Routine Visibility" ON public.routines; -- The V24 policy
DROP POLICY IF EXISTS "Users can insert their own routines" ON public.routines;
DROP POLICY IF EXISTS "Users can update their own routines" ON public.routines;
DROP POLICY IF EXISTS "Users can delete their own routines" ON public.routines;

-- 2. CREATE UNIFIED STRICT POLICY (SELECT, UPDATE, DELETE)
-- We can't use FOR ALL easily because INSERT check is different (new row doesn't have team_id checked against DB, but against payload).
-- But for Viewing/Editing existing:

-- A. SELECT (Visibility)
CREATE POLICY "Strict Routine Access" ON public.routines
FOR SELECT
USING (
    -- SUPER ADMIN OVERRIDE
    (SELECT public.is_super_admin())
    
    OR
    
    (
        -- 1. Team Context Check (If team_id exists, MUST be a member)
        (
            routines.team_id IS NULL -- Personal Routine
            OR
            EXISTS (
                SELECT 1 FROM public.team_members tm 
                WHERE tm.team_id = routines.team_id 
                AND tm.user_id = auth.uid()
            )
        )
        
        AND
        
        -- 2. Role/Permission Check (Who in the team can see it?)
        (
            -- Owner (If passed Team Check above)
            auth.uid() = owner_id
            
            OR
            
            -- Shared (If passed Team Check above)
            (
                is_shared = true
                AND
                (
                    -- User must have 'view_shared_routines'
                    EXISTS (
                        SELECT 1 FROM public.role_permissions rp
                        JOIN public.profiles p ON p.role = rp.role
                        WHERE p.id = auth.uid()
                        AND (rp.permissions->>'view_shared_routines')::boolean = true
                    )
                )
            )
        )
    )
);

-- B. UPDATE / DELETE (Management)
-- Strictly for Owners or Super Admins (AND must be in team if team_id exists)
CREATE POLICY "Strict Routine Management" ON public.routines
FOR UPDATE
USING (
    (SELECT public.is_super_admin())
    OR
    (
        auth.uid() = owner_id
        AND
        (
            routines.team_id IS NULL
            OR
            EXISTS (
                SELECT 1 FROM public.team_members tm 
                WHERE tm.team_id = routines.team_id 
                AND tm.user_id = auth.uid()
            )
        )
    )
);

CREATE POLICY "Strict Routine Deletion" ON public.routines
FOR DELETE
USING (
    (SELECT public.is_super_admin())
    OR
    (
        auth.uid() = owner_id
        AND
        (
            routines.team_id IS NULL
            OR
            EXISTS (
                SELECT 1 FROM public.team_members tm 
                WHERE tm.team_id = routines.team_id 
                AND tm.user_id = auth.uid()
            )
        )
    )
);

-- C. INSERT
-- Allow creation. We don't strictly check Team ID here because the store sets it. 
-- But we could verify the user is in the team they are assigning?
CREATE POLICY "Strict Routine Creation" ON public.routines
FOR INSERT
WITH CHECK (
    auth.uid() = owner_id
    AND
    (
        team_id IS NULL
        OR
        EXISTS (
            SELECT 1 FROM public.team_members tm 
            WHERE tm.team_id = team_id -- refers to the NEW row's team_id
            AND tm.user_id = auth.uid()
        )
    )
);

NOTIFY pgrst, 'reload schema';
