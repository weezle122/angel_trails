-- MIGRATION V24: SECURITY HARD RESET
-- Goal: Aggressively remove ANY potential leaking policies and enforce Strict Team Privacy.

-- 1. DROP ALL SUSPECT POLICIES (Legacy & Recent)
DROP POLICY IF EXISTS "View Routines with Club Scope" ON public.routines;  -- The main culprit from v9
DROP POLICY IF EXISTS "View Shared Routines" ON public.routines;           -- Intermediary
DROP POLICY IF EXISTS "View Policy" ON public.routines;                    -- Older
DROP POLICY IF EXISTS "Users can view their own routines" ON public.routines; -- v2
DROP POLICY IF EXISTS "Strict Routine Visibility" ON public.routines;      -- Current (will recreate)

-- 2. RESET MEMBER PERMISSIONS (Sanitize)
-- Ensure 'member' role has NO legacy wildcards or garbage data.
-- We reset allowed_teams to empty array [].
UPDATE public.role_permissions
SET permissions = jsonb_set(permissions, '{allowed_teams}', '[]'::jsonb)
WHERE role = 'member';

-- Ensure 'member' has view_shared_routines = true (for Team match)
UPDATE public.role_permissions
SET permissions = jsonb_set(permissions, '{view_shared_routines}', 'true'::jsonb)
WHERE role = 'member';

-- 3. RE-APPLY STRICT POLICY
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
            
            -- B. Check Permissions Or Team Membership
            (
                -- Prerequisite: User must have 'view_shared_routines' = true
                EXISTS (
                    SELECT 1 FROM public.role_permissions rp
                    JOIN public.profiles p ON p.role = rp.role
                    WHERE p.id = auth.uid()
                    AND (rp.permissions->>'view_shared_routines')::boolean = true
                )
                
                AND (
                    -- Option 1: Wildcard Access (Club Scoped) - ONLY if 'allowed_teams' contains '*'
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
                    
                    -- Option 2: Explicit Team Permission (via Role Config)
                    EXISTS (
                        SELECT 1 FROM public.role_permissions rp
                        JOIN public.profiles p ON p.role = rp.role
                        WHERE p.id = auth.uid()
                        AND routines.team_id IS NOT NULL 
                        AND rp.permissions->'allowed_teams' ? routines.team_id::text
                    )

                    OR

                    -- Option 3: AUTOMATIC TEAM MEMBERSHIP (The Primary Member Path)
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

-- 4. FORCE REFRESH SCHEMA CACHE
-- This notifies PostgREST to reload the schema immediately, clearing any cached policies.
NOTIFY pgrst, 'reload schema';
