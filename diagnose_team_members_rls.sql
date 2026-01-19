-- DIAGNOSTIC: CHECK TEAM_MEMBERS RLS
-- If 'team_members' is hidden from the user, they cannot verify their own membership in the Routines policy.

SELECT 
    policyname, 
    cmd, 
    roles 
FROM pg_policies 
WHERE tablename = 'team_members';
