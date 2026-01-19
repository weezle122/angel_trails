-- DIAGNOSTIC: LIST ACTIVE POLICIES
SELECT 
    policyname, 
    cmd, 
    roles 
FROM pg_policies 
WHERE tablename = 'routines';
