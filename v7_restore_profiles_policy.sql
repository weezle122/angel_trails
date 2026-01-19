-- RESTORE PROFILES POLICY
-- I accidentally dropped the policy that lets you read your own role.
-- Run this to fix "Lost Admin" issue.

-- 1. Ensure Policy Exists for Viewing Profiles
DROP POLICY IF EXISTS "View Profiles" ON public.profiles;
DROP POLICY IF EXISTS "Trainers can view all profiles" ON public.profiles;

CREATE POLICY "View Profiles"
  ON public.profiles FOR SELECT
  USING (
    -- Critical: Users must be able to read their own row to know their role!
    auth.uid() = id 
    
    -- Trainers can see everyone (for the Users list)
    OR (SELECT public.is_trainer())
  );

-- 2. Ensure Policy for Updating (Admin Only)
DROP POLICY IF EXISTS "Trainers can update profiles" ON public.profiles;
CREATE POLICY "Trainers can update profiles"
  ON public.profiles FOR UPDATE
  USING (
     (SELECT public.is_trainer())
  );
