-- MIGRATION V23: FIX VISIBILITY LEAK
-- Goal: Ensure no legacy policies exist and remove '*' from member permissions if present.

-- 1. CLEANUP OLD POLICIES (Aggressive)
DROP POLICY IF EXISTS "View Routines with Club Scope" ON public.routines; 
DROP POLICY IF EXISTS "View Shared Routines" ON public.routines;
DROP POLICY IF EXISTS "View Policy" ON public.routines;
DROP POLICY IF EXISTS "Users can view their own routines" ON public.routines; -- Legacy v2

-- 2. REMOVE WILDCARD FROM MEMBERS
-- If 'member' role accidentally has '*', remove it.
UPDATE public.role_permissions
SET permissions = jsonb_set(permissions, '{allowed_teams}', '[]')
WHERE role = 'member' AND (permissions->'allowed_teams' ? '*');

-- 3. ENSURE STRICT VISIBILITY IS ACTIVE
-- We re-run the V21 policy create just in case (IF NOT EXISTS is not standard for CREATE POLICY replacement, so we drop first)
-- (This is identical to V21, just ensuring it is the active one)
DROP POLICY IF EXISTS "Strict Routine Visibility" ON public.routines;

CREATE POLICY "Strict Routine Visibility" ON public.routines
FOR SELECT
USING (
    -- 1. Owner always sees their own
    auth.uid() = owner_id
    
    OR
    
    -- 2. Shared Routines
    (
        is_shared = true
        AND (
            -- A. Super Admin (Global Access)
            (SELECT public.is_super_admin())
            
            OR
            
            -- B. Check Permissions Or Membership
            (
                -- Prerequisite: User must have 'view_shared_routines' enabled
                EXISTS (
                    SELECT 1 FROM public.role_permissions rp
                    JOIN public.profiles p ON p.role = rp.role
                    WHERE p.id = auth.uid()
                    AND (rp.permissions->>'view_shared_routines')::boolean = true
                )
                
                AND (
                    -- Option 1: Wildcard Access (Club Only)
                    EXISTS (
                        SELECT 1 FROM public.role_permissions rp
                        JOIN public.profiles p ON p.role = rp.role
                        WHERE p.id = auth.uid()
                        AND rp.permissions->'allowed_teams' ? '*'
                        AND EXISTS (
                             SELECT 1 FROM public.profiles owner_prof
                             WHERE owner_prof.id = routines.owner_id
                             AND owner_prof.club_id = p.club_id
                        )
                    )
                    
                    OR
                    
                    -- Option 2: Explicit Team Permission
                    EXISTS (
                        SELECT 1 FROM public.role_permissions rp
                        JOIN public.profiles p ON p.role = rp.role
                        WHERE p.id = auth.uid()
                        AND routines.team_id IS NOT NULL 
                        AND rp.permissions->'allowed_teams' ? routines.team_id::text
                    )

                    OR

                    -- Option 3: AUTOMATIC TEAM MEMBERSHIP
                    (
                        routines.team_id IS NOT NULL 
                        AND EXISTS (
                            SELECT 1 FROM public.team_members tm
                            WHERE tm.team_id = routines.team_id
                            AND tm.user_id = auth.uid()
                        )
                    )
                )
            )
        )
    )
);
