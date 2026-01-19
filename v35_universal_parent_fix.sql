-- MIGRATION V35: UNIVERSAL PARENT FIX
-- Goal: Fix "Parent" access by addressing Data, Permissions, and Visibility Barriers simultaneously.

-- 1. FORCE PARENT PERMISSIONS (Upsert)
-- Ensure the row exists. If it doesn't, INSERT it.
INSERT INTO public.role_permissions (role, permissions)
VALUES (
    'parent', 
    jsonb_build_object(
        'manage_users', false,
        'manage_clubs', false,
        'manage_teams', false,
        'create_routines', false,
        'edit_all_routines', false,
        'view_all_profiles', true,
        'view_shared_routines', true,
        'allowed_teams', '[]'::jsonb
    )
)
ON CONFLICT (role) DO UPDATE
SET permissions = jsonb_set(
    jsonb_set(
        EXCLUDED.permissions, 
        '{view_shared_routines}', 
        'true'::jsonb
    ),
    '{allowed_teams}',
    '[]'::jsonb
);

-- 2. ENSURE PROFILE VISIBILITY (Critical for Policy Joins)
-- If the policy can't join `profiles`, it can't read the role, so it defaults to "No Permission".
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
CREATE POLICY "Users can view their own profile" ON public.profiles
FOR SELECT
USING (
    id = auth.uid()
    OR (SELECT public.is_super_admin())
    -- Trainers often need to see profiles too, but SELF is the absolute minimum requirement.
    OR (SELECT public.is_trainer())
    OR role = 'club_leader' -- Club leaders usually see all, but let's keep it simple for now to avoid recursion.
);

-- 3. ENSURE TEAM MEMBER VISIBILITY (Critical for Team Context)
-- (Re-applying V34 just to be absolutely sure)
DROP POLICY IF EXISTS "Users can view their own team membership" ON public.team_members;
CREATE POLICY "Users can view their own team membership" ON public.team_members
FOR SELECT
USING (
    user_id = auth.uid()
    OR (SELECT public.is_super_admin())
);

-- 4. FORCE REFRESH
NOTIFY pgrst, 'reload schema';
