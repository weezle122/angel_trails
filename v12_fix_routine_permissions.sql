-- FIX ROUTINE PERMISSIONS (Recalibrate for Trainers & Visibility)

-- 1. Helper: get_my_role()
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS text
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;


-- 2. ROUTINES: UPDATE
-- Allow Trainers to EDIT shared routines in their club
-- (Owners/SuperAdmin/ClubLeader already covered by previous policies, but let's be explicit/additive)

CREATE POLICY "Trainers Edit Shared Routines" ON public.routines FOR UPDATE
USING (
    (SELECT public.get_my_role()) = 'trainer'
    AND is_shared = true
    AND EXISTS (
        SELECT 1 FROM public.profiles owner_prof
        WHERE owner_prof.id = routines.owner_id
        AND owner_prof.club_id = (SELECT public.get_my_club_id())
    )
);


-- 3. PERFORMERS: INSERT/UPDATE/DELETE
-- Allow Trainers to manage performers for SHARED routines in their club

DROP POLICY IF EXISTS "Manage Performers" ON public.performers;

CREATE POLICY "Manage Performers Policy" ON public.performers FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.routines 
    JOIN public.profiles owner_prof ON owner_prof.id = routines.owner_id
    WHERE routines.id = performers.routine_id 
    AND (
        -- A. Owner
        routines.owner_id = auth.uid() 
        -- B. Super Admin
        OR (SELECT public.is_super_admin())
        -- C. Club Leader (Same Club)
        OR (
            (SELECT public.is_club_leader()) 
            AND owner_prof.club_id = (SELECT public.get_my_club_id())
        )
        -- D. Trainer (Same Club AND Shared)
        OR (
            (SELECT public.get_my_role()) = 'trainer'
            AND routines.is_shared = true
            AND owner_prof.club_id = (SELECT public.get_my_club_id())
        )
    )
  )
);


-- 4. KEYFRAMES: INSERT/UPDATE/DELETE
-- Same logic as Performers

DROP POLICY IF EXISTS "Manage Keyframes" ON public.keyframes;

CREATE POLICY "Manage Keyframes Policy" ON public.keyframes FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.routines 
    JOIN public.profiles owner_prof ON owner_prof.id = routines.owner_id
    WHERE routines.id = keyframes.routine_id 
    AND (
        -- A. Owner
        routines.owner_id = auth.uid() 
        -- B. Super Admin
        OR (SELECT public.is_super_admin())
        -- C. Club Leader (Same Club)
        OR (
            (SELECT public.is_club_leader()) 
            AND owner_prof.club_id = (SELECT public.get_my_club_id())
        )
        -- D. Trainer (Same Club AND Shared)
        OR (
            (SELECT public.get_my_role()) = 'trainer'
            AND routines.is_shared = true
            AND owner_prof.club_id = (SELECT public.get_my_club_id())
        )
    )
  )
);
