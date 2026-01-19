
import { create } from 'zustand'
import { createClient } from '@/lib/supabase'

// Initialize client for store actions
const supabase = createClient()

export type Position = { x: number; y: number }

export type TeamMember = {
    id: string
    name: string
    role: string // 'Flyer' | 'Main Base' | 'Side Base' | 'Backspot'
}

export type Team = {
    id: string
    name: string
    club_id?: string
    role_colors: Record<string, string>
    members?: TeamMember[]
}

export type Performer = {
    id: string
    name: string
    color: string
    size: number // Radius
}

export type PerformerPositions = Record<string, Position>

export type Timeline = Record<number, PerformerPositions>

interface AppState {
    // Routine Metadata
    routineId: string | null
    routineName: string
    isShared: boolean
    userRole: 'trainer' | 'parent' | 'member' | 'club_leader' | 'super_admin' | null
    clubId: string | null
    clubName: string | null

    clubs: { id: string, name: string }[] // Cache for Admin

    performers: Performer[]
    editingPerformerId: string | null // For UI
    currentPositions: PerformerPositions
    currentCount: number
    timeline: Timeline

    teams: Team[] // List of available teams

    // Actions
    setRoutineName: (name: string) => void
    setUserRole: (role: 'trainer' | 'parent' | 'member' | 'club_leader' | 'super_admin' | null) => void
    setClubInfo: (id: string | null, name: string | null) => void
    addPerformer: (performer: Partial<Performer>, initialPos?: Position) => void
    updatePerformer: (id: string, updates: Partial<Performer>) => void
    setEditingPerformerId: (id: string | null) => void // UI Action
    updatePosition: (id: string, pos: Position) => void
    setCurrentCount: (count: number) => void
    saveKeyframe: () => void

    // Async Persistence
    saveRoutine: () => Promise<void>
    loadRoutine: (id: string) => Promise<void>
    shareRoutine: () => Promise<string | null> // Returns public URL if successful
    loadRoutineList: () => Promise<any[]>
    deleteRoutine: (id: string) => Promise<void>

    // Team Actions
    fetchTeams: () => Promise<void>
    saveTeam: (name: string, members: Omit<TeamMember, 'id'>[], roleColors: Record<string, string>, teamId?: string, clubId?: string) => Promise<void>
    deleteTeam: (id: string) => Promise<void>
    loadTeamToMat: (teamId: string) => Promise<void>
    fetchTeamMembers: (teamId: string) => Promise<TeamMember[]>

    // Admin Actions
    // Admin Actions
    fetchUsers: () => Promise<any[]>
    fetchClubs: () => Promise<void>
    createClub: (name: string) => Promise<void>
    deleteUser: (userId: string) => Promise<void>
    updateUserRole: (userId: string, role?: string, clubId?: string) => Promise<void>
    toggleRoutineVisibility: (isShared: boolean) => Promise<void>
    assignUserToTeam: (userId: string, teamId: string | null) => Promise<void>
    getUserTeam: (userId: string) => Promise<string | undefined>

    // Permissions
    permissions: Record<string, Record<string, any>>
    fetchPermissions: () => Promise<void>
    updatePermission: (role: string, key: string, value: any) => Promise<void>
    addRole: (role: string) => Promise<void>
}

export const useStore = create<AppState>((set, get) => ({
    routineId: null,
    routineName: 'My Choreography',
    isShared: false,
    userRole: null,
    clubId: null,
    clubName: null,
    clubs: [],
    editingPerformerId: null,

    performers: [
        { id: '1', name: 'A', color: '#FF5733', size: 10 },
        { id: '2', name: 'B', color: '#33FF57', size: 10 },
        { id: '3', name: 'C', color: '#3357FF', size: 10 },
    ],
    currentPositions: {
        '1': { x: 100, y: 100 },
        '2': { x: 150, y: 100 },
        '3': { x: 200, y: 100 },
    },
    currentCount: 1,
    timeline: {
        1: {
            '1': { x: 100, y: 100 },
            '2': { x: 150, y: 100 },
            '3': { x: 200, y: 100 },
        }
    },
    teams: [],

    setRoutineName: (name) => set({ routineName: name }),
    setUserRole: (role) => set({ userRole: role }),
    setClubInfo: (id, name) => set({ clubId: id, clubName: name }),
    setEditingPerformerId: (id) => set({ editingPerformerId: id }),

    addPerformer: (performer, initialPos = { x: 50, y: 50 }) => set((state) => {
        const newPerformer: Performer = {
            id: performer.id || crypto.randomUUID(),
            name: performer.name || '?',
            color: performer.color || '#ff0000',
            size: performer.size || 10
        }
        return {
            performers: [...state.performers, newPerformer],
            currentPositions: { ...state.currentPositions, [newPerformer.id]: initialPos }
        }
    }),

    updatePerformer: (id, updates) => set((state) => ({
        performers: state.performers.map(p =>
            p.id === id ? { ...p, ...updates } : p
        )
    })),

    updatePosition: (id, pos) => set((state) => {
        const newPositions = {
            ...state.currentPositions,
            [id]: pos
        }
        return {
            currentPositions: newPositions,
            timeline: {
                ...state.timeline,
                [state.currentCount]: newPositions
            }
        }
    }),

    saveKeyframe: () => set((state) => ({
        timeline: {
            ...state.timeline,
            [state.currentCount]: state.currentPositions
        }
    })),

    setCurrentCount: (count) => {
        const state = get()
        // Auto-save previous
        const updatedTimeline = {
            ...state.timeline,
            [state.currentCount]: state.currentPositions
        }

        // Check if new count has data
        const nextPositions = updatedTimeline[count] || state.currentPositions

        set({
            timeline: updatedTimeline,
            currentCount: count,
            currentPositions: nextPositions
        })
    },

    saveRoutine: async () => {
        const state = get()
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
            alert('You must be logged in to save!')
            return
        }

        // 0. ID Normalization (Ensure all performers have stable UUIDs)
        // This prevents mismatch between keyframe data and performer table IDs.
        const idMap: Record<string, string> = {}
        const normalizedPerformers = state.performers.map(p => {
            // If it looks like a UUID, keep it. Else generate one.
            const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(p.id)
            if (isUUID) {
                idMap[p.id] = p.id
                return p
            } else {
                const newId = crypto.randomUUID()
                idMap[p.id] = newId
                return { ...p, id: newId }
            }
        })

        // Remap positions to use new IDs
        const remapPositions = (positions: PerformerPositions) => {
            const newPos: PerformerPositions = {}
            Object.entries(positions).forEach(([oldId, pos]) => {
                const newId = idMap[oldId] || oldId // Fallback if somehow missing
                newPos[newId] = pos
            })
            return newPos
        }

        const normalizedCurrentPositions = remapPositions(state.currentPositions)

        const normalizedTimeline: Timeline = {}
        Object.entries(state.timeline).forEach(([count, positions]) => {
            normalizedTimeline[parseInt(count)] = remapPositions(positions)
        })

        // Include current (unsaved) changes in timeline snapshot for DB
        normalizedTimeline[state.currentCount] = normalizedCurrentPositions

        // Update Local Store with stable IDs immediately
        // This prevents creating new UUIDs again next time
        set({
            performers: normalizedPerformers,
            currentPositions: normalizedCurrentPositions,
            timeline: normalizedTimeline
        })

        // 1. Get User's Team ID to associate with the routine
        // We use the helper directly or query to be safe
        const { data: teamData } = await supabase
            .from('team_members')
            .select('team_id')
            .eq('user_id', user.id)
            .maybeSingle()

        const usersTeamId = teamData?.team_id || null

        // 2. Save or Update Routine Header
        const { data: routineData, error: routineError } = await supabase
            .from('routines')
            .upsert({
                id: state.routineId || undefined,
                name: state.routineName,
                owner_id: user.id,
                team_id: usersTeamId // Automatically associate with user's team
            })
            .select()
            .single()

        if (routineError) {
            console.error('Error saving routine:', routineError)
            alert(`Failed to save routine header: ${routineError.message}`)
            return
        }

        const newRoutineId = routineData.id
        set({ routineId: newRoutineId })

        // 2. Save Performers (Delete Old -> Insert New with Explicit IDs)
        await supabase.from('performers').delete().eq('routine_id', newRoutineId)

        const performersToInsert = normalizedPerformers.map(p => ({
            id: p.id, // Important: Use the stable UUID
            routine_id: newRoutineId,
            name: p.name,
            color: p.color,
            size: p.size || 10 // Default if missing
        }))

        const { error: perfError } = await supabase.from('performers').insert(performersToInsert)
        if (perfError) console.error('Error saving performers:', perfError)

        // 3. Save Keyframes
        await supabase.from('keyframes').delete().eq('routine_id', newRoutineId)

        const keyframesToInsert = Object.entries(normalizedTimeline).map(([count, positions]) => ({
            routine_id: newRoutineId,
            count_number: parseInt(count),
            positions: positions // JSONB using new UUID keys
        }))

        const { error: kfError } = await supabase.from('keyframes').insert(keyframesToInsert)
        if (kfError) console.error('Error saving keyframes:', kfError)

        alert('Routine Saved Successfully!')
    },

    loadRoutine: async (id: string) => {
        // 1. Get Routine
        const { data: routine, error: rError } = await supabase
            .from('routines')
            .select('*')
            .eq('id', id)
            .single()

        if (rError || !routine) {
            console.error('Error loading routine:', rError)
            return
        }

        // 2. Get Performers
        const { data: performers, error: pError } = await supabase
            .from('performers')
            .select('*')
            .eq('routine_id', id)

        // 3. Get Keyframes
        const { data: keyframes, error: kError } = await supabase
            .from('keyframes')
            .select('*')
            .eq('routine_id', id)

        if (pError || kError) {
            console.error('Error loading data', pError, kError)
            return
        }

        // Rehydrate Store
        const loadedTimeline: Timeline = {}
        keyframes?.forEach((kf) => {
            loadedTimeline[kf.count_number] = kf.positions
        })

        // Sort performers to look nice?
        const loadedPerformers = (performers || []).map(p => ({
            id: p.id, // These are UUIDs now but that's fine, string type matches
            name: p.name,
            color: p.color,
            size: p.size || 10 // Default
        }))

        set({
            routineId: routine.id,
            routineName: routine.name,
            isShared: routine.is_shared || false,
            performers: loadedPerformers,
            timeline: loadedTimeline,
            currentCount: 1,
            currentPositions: loadedTimeline[1] || {} // Start at count 1
        })
    },

    loadRoutineList: async () => {
        const { data } = await supabase
            .from('routines')
            .select(`
                *,
                profiles:owner_id ( full_name ),
                teams:team_id ( name )
            `)
            .order('updated_at', { ascending: false })
        return data || []
    },

    shareRoutine: async () => {
        const state = get()
        if (!state.routineId) {
            // Auto-save first if not saved
            await state.saveRoutine()
        }

        // Re-read ID from state (it might have been set by saveRoutine)
        const id = get().routineId
        if (!id) return null

        // Set Public
        const { error } = await supabase.from('routines').update({ is_public: true }).eq('id', id)

        if (error) {
            console.error(error)
            alert('Error sharing: ' + error.message)
            return null
        }

        const url = `${window.location.origin}?routine=${id}`
        return url
    },

    deleteRoutine: async (id: string) => {
        const { error } = await supabase.from('routines').delete().eq('id', id)
        if (error) {
            console.error('Error deleting routine:', error)
            alert(`Failed to delete routine: ${error.message}`)
            return
        }
        alert('Routine deleted successfully.')
    },

    // --- TEAM ACTIONS ---

    fetchTeams: async () => {
        const { data, error } = await supabase.from('teams').select('*').order('created_at', { ascending: false })
        if (error) console.error(error)
        else set({ teams: data || [] })
    },

    saveTeam: async (name, members, roleColors, teamId, clubId) => {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) { alert('Login required'); return }

        // Determine Club ID: Use passed, or fall back to current user's club
        const targetClubId = clubId || get().clubId

        if (!targetClubId) {
            // If still null, maybe fetching? Or Super Admin strictly needs to specify?
            // For now, let RLS or DB handle errors if missing.
        }

        // 1. Upsert Team
        const { data: team, error: teamError } = await supabase.from('teams').upsert({
            id: teamId || undefined,
            name,
            owner_id: user.id,
            club_id: targetClubId,
            role_colors: roleColors
        }).select().single()

        if (teamError) { alert(teamError.message); return }

        // 2. Members: Delete old members for this team, then insert new ones
        // (A bit aggressive but simplest for maintaining sync)
        if (teamId) {
            await supabase.from('team_members').delete().eq('team_id', team.id)
        }

        const membersToInsert = members.map(m => ({
            team_id: team.id, name: m.name, role: m.role
        }))

        const { error: memError } = await supabase.from('team_members').insert(membersToInsert)
        if (memError) { alert(memError.message); return }

        alert('Team Saved!')
        get().fetchTeams()
    },

    deleteTeam: async (id) => {
        const { error } = await supabase.from('teams').delete().eq('id', id)
        if (error) alert(error.message)
        else {
            alert('Team Deleted')
            get().fetchTeams()
        }
    },

    loadTeamToMat: async (teamId) => {
        // 1. Fetch Team & Members
        const { data: team } = await supabase.from('teams').select('*').eq('id', teamId).single()
        const { data: members } = await supabase.from('team_members').select('*').eq('team_id', teamId)

        if (!team || !members) return

        const roleColors = team.role_colors as Record<string, string>

        // 2. Create Performers
        // Layout: Grid 
        const newPerformers: Performer[] = []
        const newPositions: PerformerPositions = {}

        members.forEach((m, i) => {
            const pid = crypto.randomUUID()
            const color = roleColors[m.role] || '#888888'

            newPerformers.push({
                id: pid,
                name: m.name,
                color: color,
                size: 10
            })

            // Simple Grid Layout
            const col = i % 8
            const row = Math.floor(i / 8)
            newPositions[pid] = {
                x: 100 + (col * 80),
                y: 100 + (row * 80)
            }
        })

        // 3. Reset State
        set({
            performers: newPerformers,
            currentPositions: newPositions,
            timeline: { 1: newPositions }, // Reset timeline
            currentCount: 1,
            routineId: null, // New unsaved routine
            routineName: `Routine with ${team.name}`
        })

        alert(`Loaded Team: ${team.name}`)
    },

    fetchTeamMembers: async (teamId: string) => {
        const { data } = await supabase.from('team_members').select('*').eq('team_id', teamId)
        return data || []
    },

    fetchUsers: async () => {
        const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .order('email')

        if (error) {
            console.error('Error fetching users:', error)
            return []
        }
        return data || []
    },

    // PERMISSIONS ACTIONS
    permissions: {},
    fetchPermissions: async () => {
        const { data, error } = await supabase.from('role_permissions').select('*')
        if (error) console.error(error)
        else {
            const map: Record<string, any> = {}
            data.forEach(p => map[p.role] = p.permissions)
            set({ permissions: map })
        }
    },
    updatePermission: async (role, key, value) => {
        const state = get()
        const currentPerms = state.permissions[role] || {}
        const newPerms = { ...currentPerms, [key]: value }

        const { error } = await supabase
            .from('role_permissions')
            .upsert({ role, permissions: newPerms })

        if (error) {
            alert('Failed to update permission: ' + error.message)
        } else {
            set({
                permissions: {
                    ...state.permissions,
                    [role]: newPerms
                }
            })
        }
    },
    addRole: async (role) => {
        // Enforce lower_case_underscore
        const cleanRole = role.toLowerCase().replace(/\s+/g, '_')

        // Check if exists
        const state = get()
        if (state.permissions[cleanRole]) {
            alert('Role already exists!')
            return
        }

        const defaultPerms = {
            manage_users: false,
            manage_clubs: false,
            manage_teams: false,
            create_routines: false,
            edit_all_routines: false,
            view_all_profiles: false,
            view_shared_routines: false,
            allowed_teams: [] // Default empty array
        }

        const { error } = await supabase.from('role_permissions').insert({ role: cleanRole, permissions: defaultPerms })

        if (error) {
            alert('Error creating role: ' + error.message)
        } else {
            alert(`Role '${cleanRole}' created!`)
            get().fetchPermissions()
        }
    },

    fetchClubs: async () => {
        const { data, error } = await supabase.from('clubs').select('*').order('name')
        if (!error && data) set({ clubs: data })
    },

    createClub: async (name: string) => {
        const { error } = await supabase.from('clubs').insert({ name })
        if (error) {
            alert('Error creating club: ' + error.message)
            return
        }
        alert('Club created successfully!')
        get().fetchClubs()
    },

    deleteUser: async (userId: string) => {
        const { data: { session } } = await supabase.auth.getSession()
        if (!session) return

        const res = await fetch('/api/admin/delete-user', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId, creatorId: session.user.id })
        })

        const data = await res.json()
        if (!res.ok) {
            alert('Error deleting user: ' + data.error)
            throw new Error(data.error)
        }

        // Refresh
        get().fetchUsers()
    },

    updateUserRole: async (userId, role, clubId) => {
        const updates: any = {}
        if (role) updates.role = role
        if (clubId) updates.club_id = clubId

        const { error } = await supabase
            .from('profiles')
            .update(updates)
            .eq('id', userId)

        if (error) {
            console.error('Error updating user:', error)
            alert('Failed to update user: ' + error.message)
            throw error
        }
    },

    toggleRoutineVisibility: async (isShared) => {
        const state = get()
        if (!state.routineId) {
            alert('Please save the routine first.')
            return
        }

        const { error } = await supabase
            .from('routines')
            .update({ is_shared: isShared })
            .eq('id', state.routineId)

        if (error) {
            alert('Error updating visibility: ' + error.message)
        } else {
            set({ isShared })
        }
    },

    assignUserToTeam: async (userId: string, teamId: string | null) => {
        // 1. Remove from all teams (enforce single team for this UI flow)
        // If teamId is null, checking "reserved" is enough? No, we delete all for this user.
        await supabase.from('team_members').delete().eq('user_id', userId)

        if (teamId) {
            // 2. Add to new team
            // We need a name. Fetch profile? Or just use "Member" as role.
            // For name, we assume we rely on Profile name, but team_members needs 'name' column?
            // Existing schema has 'name'. We should fill it.
            const { data: profile } = await supabase.from('profiles').select('full_name').eq('id', userId).single()

            const { error } = await supabase.from('team_members').insert({
                team_id: teamId,
                user_id: userId,
                name: profile?.full_name || 'Member',
                role: 'Backspot' // Default role
            })

            if (error) console.error('Error assigning team:', error)
        }

        // Refresh?
        get().fetchUsers()
    },

    // Helper to get which team a user is in (for UI)
    getUserTeam: async (userId: string) => {
        const { data } = await supabase.from('team_members').select('team_id').eq('user_id', userId).maybeSingle()
        return data?.team_id
    }
}))
