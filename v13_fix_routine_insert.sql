-- FIX ROUTINE INSERT POLICY

-- It seems the INSERT policy might be missing or restrictive.
-- We want ANY authenticated user to be able to create their OWN routine.

DROP POLICY IF EXISTS "Insert Routine" ON public.routines;

CREATE POLICY "Insert Routine Policy" ON public.routines FOR INSERT
WITH CHECK (
    -- Allow user to insert if they are the owner
    auth.uid() = owner_id
);

-- Also ensure DELETE is possible for Owner and Super Admin and Club Leader (of same club)
DROP POLICY IF EXISTS "Delete Routine" ON public.routines;

CREATE POLICY "Delete Routine Policy" ON public.routines FOR DELETE
USING (
    -- 1. Owner
    auth.uid() = owner_id
    
    -- 2. Super Admin
    OR (SELECT public.is_super_admin())

    -- 3. Club Leader (Same Club)
    OR (
        (SELECT public.is_club_leader())
        AND
        EXISTS (
            SELECT 1 FROM public.profiles owner_prof
            WHERE owner_prof.id = routines.owner_id
            AND owner_prof.club_id = (SELECT public.get_my_club_id())
        )
    )
);
