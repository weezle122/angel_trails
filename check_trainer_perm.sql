-- DIAGNOSTIC: CHECK TRAINER PERMISSIONS
SELECT role, permissions->'manage_teams' as manage_teams
FROM public.role_permissions 
WHERE role = 'trainer';
