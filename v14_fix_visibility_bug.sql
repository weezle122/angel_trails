-- FIX VISIBILITY BUG
-- Issue: "View Routines Policy" relies on joining `profiles`. 
-- But `v11_hide_super_admins` prevents normal users from seeing Super Admin profiles.
-- So if a Super Admin creates a routine, normal users can't see the owner's club_id, so the check fails.

-- Solution: Create a SECURITY DEFINER function to check club match without exposing the profile row.

-- 1. Helper Function
CREATE OR REPLACE FUNCTION public.check_owner_in_my_club(target_owner_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER -- Bypasses RLS
AS $$
  SELECT EXISTS (
    SELECT 1 
    FROM public.profiles owner_prof
    JOIN public.profiles my_prof ON my_prof.id = auth.uid()
    WHERE owner_prof.id = target_owner_id
    AND owner_prof.club_id = my_prof.club_id
  );
$$;

-- 2. Update Routine View Policy
DROP POLICY IF EXISTS "View Routines Policy" ON public.routines;

CREATE POLICY "View Routines Policy" ON public.routines FOR SELECT
USING (
    -- 1. Owner
    auth.uid() = owner_id
    
    -- 2. Super Admin (Sees ALL)
    OR (SELECT public.is_super_admin())

    -- 3. OR Shared (Scope: Same Club)
    OR (
        is_shared = true
        AND
        -- Use Helper to bypass Profile Visibility rules
        (SELECT public.check_owner_in_my_club(routines.owner_id))
    )
    
    -- 4. Club Leaders can see everything in their club
    OR (
        (SELECT public.is_club_leader())
        AND
        (SELECT public.check_owner_in_my_club(routines.owner_id))
    )
);

-- 3. Re-apply Trainer Edit Policy (It also relied on the join, so let's update it to be safe)
DROP POLICY IF EXISTS "Trainers Edit Shared Routines" ON public.routines;
CREATE POLICY "Trainers Edit Shared Routines" ON public.routines FOR UPDATE
USING (
    (SELECT public.get_my_role()) = 'trainer'
    AND is_shared = true
    AND (
        (SELECT public.check_owner_in_my_club(routines.owner_id))
    )
);
