-- FIX PERMISSIONS for Performers and Keyframes
-- v6 accidentally removed the ability to INSERT/UPDATE/DELETE.
-- This restores it for Owners and Trainers.

-- 1. PERFORMERS
DROP POLICY IF EXISTS "Users can insert performers to their routines" ON public.performers;
DROP POLICY IF EXISTS "Users can update performers of their routines" ON public.performers;
DROP POLICY IF EXISTS "Users can delete performers of their routines" ON public.performers;

CREATE POLICY "Manage Performers" ON public.performers FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.routines 
    WHERE id = performers.routine_id 
    AND (
        owner_id = auth.uid() 
        OR (SELECT public.is_trainer())
    )
  )
);

-- Note: We generally don't want 'Parents' to edit, even if shared. Only Owners and Trainers.

-- 2. KEYFRAMES
DROP POLICY IF EXISTS "Users can manage keyframes of their routines" ON public.keyframes; 
-- (Note: "View Keyframes" from v6 is for SELECT only, we need a policy for INSERT/UPDATE/DELETE)

CREATE POLICY "Manage Keyframes" ON public.keyframes FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.routines 
    WHERE id = keyframes.routine_id 
    AND (
        owner_id = auth.uid() 
        OR (SELECT public.is_trainer())
    )
  )
);
