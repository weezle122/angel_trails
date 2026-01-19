-- DIAGNOSTIC: CHECK PARENT SITUATION
-- Replace 'parent_user_id_here' with the actual ID if known, otherwise we list all parents.

SELECT 
    p.id as user_id, 
    p.email, 
    p.role, 
    tm.team_id as assigned_team_id
FROM public.profiles p
LEFT JOIN public.team_members tm ON p.id = tm.user_id
WHERE p.role = 'parent';

-- Also check sample routine visibility for a known team
-- (This part is just for reference, we can't 'simulate' a user easily in SQL without set_config)
