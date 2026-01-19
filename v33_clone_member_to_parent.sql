-- MIGRATION V33: CLONE MEMBER PERMISSIONS TO PARENT
-- Goal: Make 'parent' role identifical to 'member' role in every way except the name.

-- We simply copy the JSONB value from member to parent.
UPDATE public.role_permissions
SET permissions = (
    SELECT permissions 
    FROM public.role_permissions 
    WHERE role = 'member'
)
WHERE role = 'parent';

-- Verify they are now identical
SELECT role, permissions 
FROM public.role_permissions 
WHERE role IN ('member', 'parent');
