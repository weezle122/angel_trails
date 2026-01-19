-- INTERNAL SHARING MIGRATION
-- Run in Supabase SQL Editor

-- 1. Add is_shared column
ALTER TABLE public.routines 
ADD COLUMN IF NOT EXISTS is_shared boolean DEFAULT false;

-- 2. Update RLS for Routines
DROP POLICY IF EXISTS "Users can view their own routines" ON public.routines;
DROP POLICY IF EXISTS "Trainers can view all profiles" ON public.profiles; -- (Cleanup if needed, but we focus on routines here)

CREATE POLICY "View Policy" ON public.routines FOR SELECT
USING (
  -- 1. Owner can always see
  auth.uid() = owner_id 
  -- 2. OR it is shared (for anyone logged in)
  OR is_shared = true
  -- 3. OR User is a trainer (Trainers see everything)
  OR (SELECT public.is_trainer())
);

-- Note: We assume 'public.is_trainer()' exists from v5. 
-- If not, it falls back to Owner/Shared logic which is safer.

-- 3. Update Performers/Keyframes to inherit visibility
-- (They usually check the parent routine loop, but let's ensure they check is_shared too)

DROP POLICY IF EXISTS "Users can view performers of their routines" ON public.performers;
CREATE POLICY "View Performers" ON public.performers FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.routines 
    WHERE id = performers.routine_id 
    AND (
        owner_id = auth.uid() 
        OR is_shared = true
        OR (SELECT public.is_trainer())
    )
  )
);

DROP POLICY IF EXISTS "Users can manage keyframes of their routines" ON public.keyframes;
CREATE POLICY "View Keyframes" ON public.keyframes FOR SELECT
USING (
   EXISTS (
    SELECT 1 FROM public.routines 
    WHERE id = keyframes.routine_id 
    AND (
        owner_id = auth.uid() 
        OR is_shared = true
        OR (SELECT public.is_trainer())
    )
  )
);

-- Insert/Update/Delete still restricted to Owner (or Trainer via previous policies)
-- ensuring Parents can't edit even if shared.
