-- FIX 500 ERROR (Infinite Recursion)
-- Run this in Supabase SQL Editor

-- 1. Create a secure function to check role (bypasses RLS)
-- This function runs with "superuser" privileges (SECURITY DEFINER) 
-- so it can read the role without triggering the infinite loop.
CREATE OR REPLACE FUNCTION public.is_trainer()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid()
    AND role = 'trainer'
  );
$$;

-- 2. Update Profiles Policy to use the function
DROP POLICY IF EXISTS "Trainers can view all profiles" ON public.profiles;
CREATE POLICY "Trainers can view all profiles"
  ON public.profiles FOR SELECT
  USING (
    auth.uid() = id OR is_trainer()
  );

DROP POLICY IF EXISTS "Trainers can update profiles" ON public.profiles;
CREATE POLICY "Trainers can update profiles"
  ON public.profiles FOR UPDATE
  USING (
    auth.uid() = id OR is_trainer()
  );

-- Optional: Update Routines policy to use this helper too (cleaner)
DROP POLICY IF EXISTS "Trainers can insert routines" ON public.routines;
CREATE POLICY "Trainers can insert routines"
  ON public.routines FOR INSERT
  WITH CHECK ( 
    auth.uid() = owner_id AND is_trainer()
  );
