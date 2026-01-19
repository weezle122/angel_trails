-- MIGRATION V32: FIX PARENT PERMISSIONS
-- Goal: Ensure 'parent' role has 'view_shared_routines' enabled.
-- This is required by the Strict Policy to allow viewing Team routines.

UPDATE public.role_permissions
SET permissions = jsonb_set(
    COALESCE(permissions, '{}'::jsonb), 
    '{view_shared_routines}', 
    'true'::jsonb
)
WHERE role = 'parent';

-- Reset Allowed Teams (Sanitize like Member)
UPDATE public.role_permissions
SET permissions = jsonb_set(permissions, '{allowed_teams}', '[]'::jsonb)
WHERE role = 'parent';

-- Verify the update
SELECT role, permissions 
FROM public.role_permissions 
WHERE role = 'parent';
