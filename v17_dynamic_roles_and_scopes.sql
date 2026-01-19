-- MIGRATION: DYNAMIC ROLES AND TEAM SCOPES
-- 1. Add team_id to routines
ALTER TABLE public.routines 
ADD COLUMN IF NOT EXISTS team_id uuid REFERENCES public.teams(id);

-- 2. Update Role Permissions with new default keys for existing roles
-- We add 'view_shared_routines' and 'allowed_teams' defaults.
-- Super Admins get access to everything ('*')
UPDATE public.role_permissions
SET permissions = permissions || '{"view_shared_routines": true, "allowed_teams": ["*"]}'::jsonb
WHERE role = 'super_admin';

-- Club Leaders get access to everything in their scope (conceptually '*'), 
-- but effectively they usually see everything in their club. 
-- For now, let's give them '*' so the policy allows them to see any shared routine that reaches them (RLS might filter by club owner separately?)
-- Actually, let's just enable it for leaders.
UPDATE public.role_permissions
SET permissions = permissions || '{"view_shared_routines": true, "allowed_teams": ["*"]}'::jsonb
WHERE role = 'club_leader';

-- Trainers: Can view shared routines, but maybe we want to restrict them later. For now, default to all.
UPDATE public.role_permissions
SET permissions = permissions || '{"view_shared_routines": true, "allowed_teams": ["*"]}'::jsonb
WHERE role = 'trainer';

-- Parents/Members: Default to false or specific.
UPDATE public.role_permissions
SET permissions = permissions || '{"view_shared_routines": false, "allowed_teams": []}'::jsonb
WHERE role IN ('parent', 'member');


-- 3. RLS Policy for Routines
-- We want a policy that says: If routine is shared, check permissions.
-- Note: We must drop old policies if they conflict.
-- Assuming "View Shared Routines" policy exists, we replace or augment it.

DROP POLICY IF EXISTS "View Shared Routines" ON public.routines;

CREATE POLICY "View Shared Routines via Permissions" ON public.routines
FOR SELECT
USING (
    is_shared = true
    AND (
        -- 1. Super Admin bypass (always true via permissions or helper)
        (SELECT public.is_super_admin())
        OR
        -- 2. Check Role Permissions
        EXISTS (
            SELECT 1 FROM public.role_permissions rp
            JOIN public.profiles p ON p.role = rp.role
            WHERE p.id = auth.uid()
            AND (
                 -- Permission enabled
                 (rp.permissions->>'view_shared_routines')::boolean = true
                 AND (
                     -- Wildcard access
                     rp.permissions->'allowed_teams' ? '*'
                     OR
                     -- Specific Team ID match
                     (routines.team_id IS NOT NULL AND rp.permissions->'allowed_teams' ? routines.team_id::text)
                 )
            )
        )
    )
);

-- Ensure profiles role column is text (it should be, but good to verify if we want custom strings)
-- We can't easily alter it if it's an enum, but typical Supabase setup uses text or check constraint.
-- If it's a constraint, we might need to drop it.
-- We'll assume it's text for now as most starter kits use text. 
-- If there's a check constraint "profiles_role_check", we should drop it to allow dynamic roles.

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'profiles_role_check') THEN
    ALTER TABLE public.profiles DROP CONSTRAINT profiles_role_check;
  END IF;
END $$;
