-- HIDE SUPER ADMINS FROM NON-SUPER ADMINS

DROP POLICY IF EXISTS "View Profiles Policy" ON public.profiles;

CREATE POLICY "View Profiles Policy" ON public.profiles FOR SELECT
USING (
    -- 1. Can see self
    auth.uid() = id
    
    -- 2. OR Viewer is Super Admin (Sees ALL)
    OR (SELECT public.is_super_admin())

    -- 3. OR Shares the same club AND Target is NOT Super Admin
    OR (
        club_id = (SELECT public.get_my_club_id())
        AND
        role != 'super_admin'  -- Super Admins are invisible to normal club members
    )
);
