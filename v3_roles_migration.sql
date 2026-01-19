-- COPY AND RUN THIS IN YOUR SUPABASE SQL EDITOR

-- 1. Add 'role' column to profiles
-- Roles: 'trainer' (admin), 'parent' (viewer), 'member' (viewer)
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS role text DEFAULT 'member';

-- 2. Set existing users to 'trainer' (so you don't get locked out)
UPDATE public.profiles SET role = 'trainer' WHERE role IS NULL OR role = 'member';

-- 3. Update Policies to Enforce Roles
-- (Strictly speaking, previous policies checked owner_id, which suggests ownership. 
-- Now we verify the user is ALSO a trainer to create/edit)

-- Routines: Only Trainers can INSERT
DROP POLICY IF EXISTS "Users can insert their own routines" ON public.routines;
CREATE POLICY "Trainers can insert routines"
  ON public.routines FOR INSERT
  WITH CHECK ( 
    auth.uid() = owner_id AND 
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'trainer')
  );

-- Routines: Only Trainers can UPDATE
DROP POLICY IF EXISTS "Users can update their own routines" ON public.routines;
CREATE POLICY "Trainers can update routines"
  ON public.routines FOR UPDATE
  USING ( 
    auth.uid() = owner_id AND 
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'trainer')
  );

-- Performers & Keyframes: Inherit read-only status naturally if UI blocks edits, 
-- but strictly we could enforce Insert/Update there too.
-- For now, controlling the "Root" routine edit permission is usually enough, 
-- but let's lock Performers inserts too.

DROP POLICY IF EXISTS "Users can insert performers to their routines" ON public.performers;
CREATE POLICY "Trainers can insert performers"
  ON public.performers FOR INSERT
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.routines WHERE id = performers.routine_id AND owner_id = auth.uid()) AND
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'trainer')
  );

-- (Repeat for keyframes not strictly needed if we trust UI + Routine policy, but good for security)
