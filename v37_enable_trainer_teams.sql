-- MIGRATION V37: ENABLE TRAINER TEAM MANAGEMENT
-- Goal: Explicitly grant 'manage_teams' permission to the 'trainer' role.

UPDATE public.role_permissions
SET permissions = jsonb_set(
    COALESCE(permissions, '{}'::jsonb), 
    '{manage_teams}', 
    'true'::jsonb
)
WHERE role = 'trainer';

-- Verify
SELECT role, permissions->'manage_teams' as manage_teams
FROM public.role_permissions 
WHERE role = 'trainer';
