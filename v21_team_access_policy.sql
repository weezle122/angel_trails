-- MIGRATION V21: TEAM ACCESS POLICY
-- Run this AFTER v20 (Schema Fix)

-- 1. Update Default Permissions for Roles
UPDATE public.role_permissions
SET permissions = jsonb_set(permissions, '{view_shared_routines}', 'true')
WHERE role IN ('member', 'trainer', 'parent', 'club_leader');

-- 2. Apply New Policy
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
