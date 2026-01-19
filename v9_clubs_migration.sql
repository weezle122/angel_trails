-- CLUBS & MULTI-TENANCY MIGRATION

-- 1. Create Clubs Table
CREATE TABLE IF NOT EXISTS public.clubs (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    name text NOT NULL,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.clubs ENABLE ROW LEVEL SECURITY;

-- Allow everyone to read club names (needed for UI context)
CREATE POLICY "Clubs are viewable by everyone" ON public.clubs FOR SELECT USING (true);


-- 2. Add club_id to Profiles
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS club_id uuid REFERENCES public.clubs(id);

-- 3. Create Default Clubs and Migrate Existing Users
DO $$
DECLARE
    storm_id uuid;
    seahawks_id uuid;
BEGIN
    -- Insert Default Clubs
    INSERT INTO public.clubs (name) VALUES ('Storm Cheerleading') RETURNING id INTO storm_id;
    INSERT INTO public.clubs (name) VALUES ('Seahawks') RETURNING id INTO seahawks_id;

    -- Assign ALL existing users to 'Storm Cheerleading' by default
    UPDATE public.profiles SET club_id = storm_id WHERE club_id IS NULL;
END $$;


-- 4. Update Role Constraint to include 'club_leader'
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_role_check 
CHECK (role IN ('trainer', 'parent', 'member', 'club_leader'));


-- 5. FUNCTION: is_club_leader()
-- Helper to check if current user is a leader of their asserted club
CREATE OR REPLACE FUNCTION public.is_club_leader()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
    AND role = 'club_leader'
  );
$$;

-- 6. Helper: get_my_club_id()
CREATE OR REPLACE FUNCTION public.get_my_club_id()
RETURNS uuid
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT club_id FROM public.profiles WHERE id = auth.uid();
$$;


-- 7. UPDATE RLS: PROFILES
-- Users can see profiles ONLY from their own club.
DROP POLICY IF EXISTS "View Profiles" ON public.profiles;
DROP POLICY IF EXISTS "Trainers can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Trainers can update profiles" ON public.profiles;

CREATE POLICY "View Club Profiles" ON public.profiles FOR SELECT
USING (
    -- Can see self
    auth.uid() = id
    -- OR shares the same club
    OR club_id = (SELECT public.get_my_club_id())
);

CREATE POLICY "Leaders Manage Club Profiles" ON public.profiles FOR UPDATE
USING (
    -- Must be a leader
    (SELECT public.is_club_leader())
    -- AND target must be in same club
    AND club_id = (SELECT public.get_my_club_id())
);


-- 8. UPDATE RLS: ROUTINES
-- Visibility: Owner OR (Shared AND Same Club)
DROP POLICY IF EXISTS "View Policy" ON public.routines;

CREATE POLICY "View Routines with Club Scope" ON public.routines FOR SELECT
USING (
    -- 1. Owner
    auth.uid() = owner_id
    
    -- 2. OR Shared (Scope: Logic now implies 'Shared with Club')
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
    
    -- 3. Club Leaders can see everything in their club (Optional, but usually desired for Admins)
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


-- 9. UPDATE RLS: PERFORMERS & KEYFRAMES inheritance
-- They rely on checking the parent Routine, so as long as the Routine policy is secure, they are secure.
-- But let's verify their existing policies use 'EXISTS (SELECT 1 FROM routines ...)'
-- Yes, v8 set them to check routines.
-- However, we should re-apply the "Manage" policies to allow Club Leaders to edit if desired?
-- User said "Club Leader role that manages all the permissions".
-- For now, let's keep Edit restricted to Owner or (maybe) Club Leader.

-- Let's update "Manage Performers" to include Club Leader of the SAME club.
DROP POLICY IF EXISTS "Manage Performers" ON public.performers;
CREATE POLICY "Manage Performers" ON public.performers FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.routines 
    JOIN public.profiles owner_prof ON owner_prof.id = routines.owner_id
    WHERE routines.id = performers.routine_id 
    AND (
        routines.owner_id = auth.uid() 
        OR (
            (SELECT public.is_club_leader()) 
            AND owner_prof.club_id = (SELECT public.get_my_club_id())
        )
    )
  )
);

DROP POLICY IF EXISTS "Manage Keyframes" ON public.keyframes;
CREATE POLICY "Manage Keyframes" ON public.keyframes FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.routines 
    JOIN public.profiles owner_prof ON owner_prof.id = routines.owner_id
    WHERE routines.id = keyframes.routine_id 
    AND (
        routines.owner_id = auth.uid() 
        OR (
            (SELECT public.is_club_leader()) 
            AND owner_prof.club_id = (SELECT public.get_my_club_id())
        )
    )
  )
);
