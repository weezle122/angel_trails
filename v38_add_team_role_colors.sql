-- MIGRATION V38: ADD ROLE COLORS TO TEAMS
-- Goal: Store role color configuration in the teams table (JSONB).

ALTER TABLE public.teams 
ADD COLUMN IF NOT EXISTS role_colors jsonb DEFAULT '{}'::jsonb;

-- Optional: Update existing teams with defaults if null?
UPDATE public.teams 
SET role_colors = '{
    "Flyer": "#ef4444",
    "Main Base": "#22c55e",
    "Side Base": "#3b82f6",
    "Backspot": "#eab308"
}'::jsonb
WHERE role_colors IS NULL OR role_colors = '{}'::jsonb;

NOTIFY pgrst, 'reload schema';
