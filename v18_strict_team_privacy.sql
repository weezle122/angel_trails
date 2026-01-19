-- MIGRATION: STRICT TEAM PRIVACY
-- The goal is to remove "implicit club sharing" and rely strictly on Role Permissions (allowed_teams).

-- 1. Drop the legacy broad policies which might grant access based on Club ID alone.
-- Found in v9_clubs_migration.sql
DROP POLICY IF EXISTS "View Routines with Club Scope" ON public.routines;

-- Drop older policies if they resurfaced or weren't cleaned up
DROP POLICY IF EXISTS "View Policy" ON public.routines;
DROP POLICY IF EXISTS "View Shared Routines" ON public.routines;

-- 2. Verify and Re-assert the Strict Policy (from v17)
-- We ensure this is the ONLY policy governing SELECT for non-owners.
-- (Note: Owner access is usually covered by a separate policy or included in the main one. 
-- v17's "View Shared Routines via Permissions" only covered `is_shared = true`.
-- We need to make sure OWNERS can still see their own Private routines!)

-- Let's create a comprehensive "View Routines" policy that combines Owner Access + Permission Access.

DROP POLICY IF EXISTS "View Shared Routines via Permissions" ON public.routines;

CREATE POLICY "Strict Routine Visibility" ON public.routines
FOR SELECT
USING (
    -- 1. Owner always sees their own
    auth.uid() = owner_id
    
    OR
    
    -- 2. Shared Routines are visible ONLY if allowed by Perms
    (
        is_shared = true
        AND (
            -- A. Super Admin (Global Access)
            (SELECT public.is_super_admin())
            
            OR
            
            -- B. Role-based Permission Check
            EXISTS (
                SELECT 1 FROM public.role_permissions rp
                JOIN public.profiles p ON p.role = rp.role
                WHERE p.id = auth.uid()
                AND (rp.permissions->>'view_shared_routines')::boolean = true
                AND (
                    -- Wildcard: Can see ALL shared routines (maybe within club? usually yes, let's keep it global or club-scoped?)
                    -- User Request: "team within a club can not view each others"
                    -- This implies even wildcard might need to be scoped to Club if we want multi-tenancy safe?
                    -- But currently `allowed_teams` is explicit. If I give wildcard, I explicitly mean "All Teams".
                    -- However, for safety, we should probably restrict "Wildcard" to "All Teams IN MY CLUB".
                    
                    (
                        rp.permissions->'allowed_teams' ? '*'
                        -- SAFETY: Even with Wildcard, strict multi-tenancy means only matching Club.
                        -- We assume teams belong to clubs. 
                        -- If I am a Trainer in Club A, '*' shouldn't show Routines from Club B.
                        AND EXISTS (
                           SELECT 1 FROM public.profiles owner_prof
                           WHERE owner_prof.id = routines.owner_id
                           AND owner_prof.club_id = (SELECT public.get_my_club_id())
                        )
                    )
                    
                    OR
                    
                    -- Explicit Team Match
                    (
                        routines.team_id IS NOT NULL 
                        AND rp.permissions->'allowed_teams' ? routines.team_id::text
                    )
                )
            )
        )
    )
);

-- 3. Cleanup: Ensure Profiles and Teams are still accessible within Club for the UI to work
-- (Policies in v9 and v15 generally handle this correctly: "View Club Profiles", "View Teams Policy")
-- We leave those as is, assuming "Members" can see "Team Names" but not "Routines" unless authorized.
