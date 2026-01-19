-- DIAGNOSTIC: DEEP RELATIONSHIP CHECK
-- We need to check if the Parent (let's assume we find one) matches the target routine.

WITH target_parent AS (
    SELECT id, role, email FROM public.profiles WHERE role = 'parent' LIMIT 1
),
parent_teams AS (
    SELECT tm.team_id, tm.user_id 
    FROM public.team_members tm
    JOIN target_parent tp ON tm.user_id = tp.id
),
target_routine AS (
    -- Just pick ANY shared routine that belongs to a team
    SELECT id, name, team_id, is_shared, owner_id 
    FROM public.routines 
    WHERE is_shared = true AND team_id IS NOT NULL 
    LIMIT 1
)
SELECT 
    tp.email as parent_email,
    tp.role as parent_role,
    pt.team_id as parent_team_id,
    tr.name as routine_name,
    tr.team_id as routine_team_id,
    tr.is_shared as routine_is_shared,
    (pt.team_id = tr.team_id) as TEAMS_MATCH
FROM target_parent tp
CROSS JOIN target_routine tr
LEFT JOIN parent_teams pt ON tp.id = pt.user_id;

-- ALSO CHECK PERMISSIONS
SELECT role, permissions->'view_shared_routines' as view_shared 
FROM public.role_permissions 
WHERE role = 'parent';
