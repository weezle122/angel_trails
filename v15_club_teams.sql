-- MIGRATION: CLUBS FOR TEAMS
-- 1. Add club_id to teams
ALTER TABLE public.teams 
ADD COLUMN IF NOT EXISTS club_id uuid REFERENCES public.clubs(id);

-- 2. Migrate existing teams to 'Storm Cheerleading' (Default)
-- We need to find the Storm ID.
DO $$
DECLARE
    storm_id uuid;
BEGIN
    SELECT id INTO storm_id FROM public.clubs WHERE name = 'Storm Cheerleading' LIMIT 1;
    
    IF storm_id IS NOT NULL THEN
        UPDATE public.teams SET club_id = storm_id WHERE club_id IS NULL;
    END IF;
END $$;

-- 3. RLS for TEAMS
ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "View Teams" ON public.teams;
DROP POLICY IF EXISTS "Manage Teams" ON public.teams;

-- 3.1 VIEW: Visible if Owner OR Same Club OR Super Admin
CREATE POLICY "View Teams Policy" ON public.teams FOR SELECT
USING (
    -- Owner
    auth.uid() = owner_id
    -- Super Admin
    OR (SELECT public.is_super_admin())
    -- Same Club (Any member in the club can see the available teams for that club?)
    -- Yes, usually members need to see teams to join/view.
    OR (
        club_id = (SELECT public.get_my_club_id())
    )
);

-- 3.2 MANAGE: Owner OR Club Leader (Same Club) OR Super Admin
CREATE POLICY "Manage Teams Policy" ON public.teams FOR ALL
USING (
    -- Owner
    auth.uid() = owner_id
    -- Super Admin
    OR (SELECT public.is_super_admin())
    -- Club Leader of that Club
    OR (
        (SELECT public.is_club_leader())
        AND 
        club_id = (SELECT public.get_my_club_id())
    )
);

-- 4. RLS for TEAM MEMBERS
-- They inherit access via team_id, but let's make it explicit or rely on parent.
-- Current policy default might be restrictive. Let's fix it.
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "View Team Members" ON public.team_members;
DROP POLICY IF EXISTS "Manage Team Members" ON public.team_members;

CREATE POLICY "View Team Members Policy" ON public.team_members FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.teams 
        WHERE teams.id = team_members.team_id
        AND (
            teams.owner_id = auth.uid()
            OR (SELECT public.is_super_admin())
            OR teams.club_id = (SELECT public.get_my_club_id())
        )
    )
);

CREATE POLICY "Manage Team Members Policy" ON public.team_members FOR ALL
USING (
    EXISTS (
        SELECT 1 FROM public.teams 
        WHERE teams.id = team_members.team_id
        AND (
            teams.owner_id = auth.uid()
            OR (SELECT public.is_super_admin())
            OR (
                (SELECT public.is_club_leader())
                AND 
                teams.club_id = (SELECT public.get_my_club_id())
            )
        )
    )
);
