-- DIAGNOSTIC: CHECK TEAMS RLS
SELECT 
    policyname, 
    cmd, 
    roles 
FROM pg_policies 
WHERE tablename = 'teams';
