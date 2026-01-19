-- SUPER ADMIN MIGRATION

-- 1. Update Role Constraint to include 'super_admin'
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_role_check 
CHECK (role IN ('trainer', 'parent', 'member', 'club_leader', 'super_admin'));

-- 2. Helper: is_super_admin()
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
    AND role = 'super_admin'
  );
$$;

-- 3. UPDATE RLS: PROFILES (Global Access for Super Admin)
DROP POLICY IF EXISTS "View Club Profiles" ON public.profiles;
DROP POLICY IF EXISTS "Leaders Manage Club Profiles" ON public.profiles;

CREATE POLICY "View Profiles Policy" ON public.profiles FOR SELECT
USING (
    -- Can see self
    auth.uid() = id
    -- OR Super Admin (Sees ALL)
    OR (SELECT public.is_super_admin())
    -- OR shares the same club
    OR club_id = (SELECT public.get_my_club_id())
);

CREATE POLICY "Manage Profiles Policy" ON public.profiles FOR UPDATE
USING (
    -- Super Admin (Can edit ALL)
    (SELECT public.is_super_admin())
    -- OR Club Leader editing their OWN club
    OR (
        (SELECT public.is_club_leader())
        AND club_id = (SELECT public.get_my_club_id())
    )
);

-- Note: INSERT is usually handled by Trigger or Admin API, but if we allowed client-side insert:
CREATE POLICY "Insert Profiles Policy" ON public.profiles FOR INSERT
WITH CHECK (
    (SELECT public.is_super_admin())
    OR auth.uid() = id -- Self registration (if enabled)
);


-- 4. UPDATE RLS: ROUTINES (Global Access for Super Admin)
DROP POLICY IF EXISTS "View Routines with Club Scope" ON public.routines;

CREATE POLICY "View Routines Policy" ON public.routines FOR SELECT
USING (
    -- 1. Owner
    auth.uid() = owner_id
    
    -- 2. Super Admin (Sees ALL)
    OR (SELECT public.is_super_admin())

    -- 3. OR Shared (Scope: Logic now implies 'Shared with Club')
    OR (
        is_shared = true
        AND
        -- Check if owner's club == viewer's club
        EXISTS (
            SELECT 1 FROM public.profiles owner_prof
            WHERE owner_prof.id = routines.owner_id
            AND owner_prof.club_id = (SELECT public.get_my_club_id())
        )
    )
    
    -- 4. Club Leaders can see everything in their club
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

-- 5. UPDATE RLS: CLUBS (Super Admin can Manage)
-- Previously: "Clubs are viewable by everyone" (SELECT true)
-- We need to allow INSERT/UPDATE for Super Admin

CREATE POLICY "Super Admin Manage Clubs" ON public.clubs FOR ALL
USING (
    (SELECT public.is_super_admin())
);


-- 6. ASSIGN SUPER ADMIN ROLE TO USER
UPDATE public.profiles
SET role = 'super_admin'
WHERE email = 'k.angelvik@gmail.com';

