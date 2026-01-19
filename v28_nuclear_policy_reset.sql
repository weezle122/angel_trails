-- MIGRATION V28: NUCLEAR POLICY RESET
-- Goal: Fix visibility leak by purging ALL existing policies on 'routines' dynamically.
-- This handles cases where policy names might mismatch or be unknown.

-- 1. DYNAMICALLY DROP ALL POLICIES ON 'routines'
DO $$
DECLARE
    pol record;
BEGIN
    FOR pol IN SELECT policyname FROM pg_policies WHERE tablename = 'routines' LOOP
        RAISE NOTICE 'Dropping policy: %', pol.policyname;
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.routines', pol.policyname);
    END LOOP;
END $$;

-- 2. RE-APPLY STRICT TEAM OWNERSHIP (From V26)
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

-- B. UPDATE (Management)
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

-- C. DELETE (Management)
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

-- D. INSERT (Creation)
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

-- 3. FORCE REFRESH
NOTIFY pgrst, 'reload schema';
