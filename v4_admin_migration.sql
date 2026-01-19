-- COPY AND RUN THIS IN SUPABASE SQL EDITOR

-- Update Profiles Policy to allow Trainers to view ALL profiles
DROP POLICY IF EXISTS "Public profiles are viewable by everyone." ON public.profiles;
CREATE POLICY "Trainers can view all profiles"
  ON public.profiles FOR SELECT
  USING ( 
    -- User can see themselves OR user is a trainer
    auth.uid() = id OR 
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'trainer')
  );

-- Update Profiles Policy to allow Trainers to update roles
DROP POLICY IF EXISTS "Users can update own profile." ON public.profiles;
CREATE POLICY "Trainers can update profiles"
  ON public.profiles FOR UPDATE
  USING (
    -- User can update themselves OR user is a trainer
    auth.uid() = id OR 
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'trainer')
  );
