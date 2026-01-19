-- COPY AND RUN THIS IN YOUR SUPABASE SQL EDITOR

-- 1. Add the "is_public" column to routines
ALTER TABLE public.routines 
ADD COLUMN IF NOT EXISTS is_public boolean DEFAULT false;

-- 2. Update Routines Policy (Allow viewing if owner OR public)
DROP POLICY IF EXISTS "Users can view their own routines" ON public.routines;
CREATE POLICY "Users can view their own routines"
  ON public.routines FOR SELECT
  USING ( auth.uid() = owner_id OR is_public = true );

-- 3. Update Performers Policy (Allow viewing if routine is public)
DROP POLICY IF EXISTS "Users can view performers of their routines" ON public.performers;
CREATE POLICY "Users can view performers of their routines"
  ON public.performers FOR SELECT
  USING ( 
    EXISTS (
      SELECT 1 FROM public.routines 
      WHERE id = performers.routine_id 
      AND (owner_id = auth.uid() OR is_public = true)
    ) 
  );

-- 4. Update Keyframes Policy (Allow viewing if routine is public)
DROP POLICY IF EXISTS "Users can manage keyframes of their routines" ON public.keyframes;
CREATE POLICY "Users can manage keyframes of their routines"
  ON public.keyframes FOR ALL
  USING ( 
    EXISTS (
      SELECT 1 FROM public.routines 
      WHERE id = keyframes.routine_id 
      AND (owner_id = auth.uid() OR is_public = true)
    ) 
  );
