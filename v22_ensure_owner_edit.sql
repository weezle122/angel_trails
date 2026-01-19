-- MIGRATION V22: ENSURE OWNER EDIT RIGHTS
-- Goal: Guarantee that the Owner can always Edit (Update) and Delete their own routines.
-- This serves as a fallback/fundamental rule regardless of other sharing policies.

-- 1. Clean up potential fragmented policies
DROP POLICY IF EXISTS "Users can update their own routines" ON public.routines;
DROP POLICY IF EXISTS "Users can delete their own routines" ON public.routines;
DROP POLICY IF EXISTS "Owner Manage Routines" ON public.routines;

-- 2. Create Comprehensive Owner Policy
-- We use FOR ALL to cover SELECT, INSERT, UPDATE, DELETE.
-- This ensures the Owner is never locked out of their own creation.
CREATE POLICY "Owner Manage Routines" ON public.routines
FOR ALL
USING (auth.uid() = owner_id)
WITH CHECK (auth.uid() = owner_id);

-- Note: Multiple policies are additive (OR logic).
-- So "Strict Routine Visibility" (v21) handles viewing shared stuff.
-- This policy handles full control of OWN stuff.
