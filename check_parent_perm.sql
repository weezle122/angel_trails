-- DIAGNOSTIC: CHECK PARENT PERMISSIONS
SELECT role, permissions 
FROM public.role_permissions 
WHERE role = 'parent';
