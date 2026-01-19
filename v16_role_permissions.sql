-- Create role_permissions table
CREATE TABLE IF NOT EXISTS public.role_permissions (
    role text PRIMARY KEY,
    permissions jsonb DEFAULT '{}'::jsonb,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;

-- Policy: Only Super Admin can view/edit permissions
CREATE POLICY "Super Admin Manage Permissions" ON public.role_permissions
USING (public.is_super_admin())
WITH CHECK (public.is_super_admin());

-- Policy: Authenticated users can read permissions (to check their own access)
-- Actually, a helper function is safer to avoid exposing the whole table if strictly needed, 
-- but reading the table is generally fine for the UI to know what to show.
CREATE POLICY "Public Read Permissions" ON public.role_permissions
FOR SELECT
USING (true);

-- Seed Default Permissions
INSERT INTO public.role_permissions (role, permissions) VALUES
('super_admin', '{
    "manage_users": true,
    "manage_clubs": true,
    "manage_teams": true,
    "create_routines": true,
    "edit_all_routines": true,
    "view_all_profiles": true
}'),
('club_leader', '{
    "manage_users": true,
    "manage_clubs": false,
    "manage_teams": true,
    "create_routines": true,
    "edit_all_routines": true,
    "view_all_profiles": true
}'),
('trainer', '{
    "manage_users": false,
    "manage_clubs": false,
    "manage_teams": false,
    "create_routines": true,
    "edit_all_routines": false,
    "view_all_profiles": true
}'),
('parent', '{
    "manage_users": false,
    "manage_clubs": false,
    "manage_teams": false,
    "create_routines": false,
    "edit_all_routines": false,
    "view_all_profiles": false
}'),
('member', '{
    "manage_users": false,
    "manage_clubs": false,
    "manage_teams": false,
    "create_routines": false,
    "edit_all_routines": false,
    "view_all_profiles": false
}')
ON CONFLICT (role) DO NOTHING;
