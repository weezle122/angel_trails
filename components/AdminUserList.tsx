import React, { useEffect, useState } from 'react'
import { useStore } from '@/store/useStore'
import { createClient } from '@/lib/supabase'

const supabase = createClient()

export default function AdminUserList({ onClose, embedded = false }: { onClose: () => void, embedded?: boolean }) {
    const [users, setUsers] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [newUser, setNewUser] = useState({ email: '', password: '', fullName: '', role: 'member' })
    const [creating, setCreating] = useState(false)

    // New Store Actions
    const { fetchUsers, fetchClubs, updateUserRole, clubName, fetchTeams, teams, assignUserToTeam } = useStore()
    const [userTeams, setUserTeams] = useState<Record<string, string>>({})

    useEffect(() => {
        loadUsers()
        fetchClubs()
        fetchTeams()
        loadUserTeams()
    }, [])

    const loadUserTeams = async () => {
        const { data } = await supabase.from('team_members').select('user_id, team_id')
        if (data) {
            const map: Record<string, string> = {}
            data.forEach(tm => map[tm.user_id] = tm.team_id)
            setUserTeams(map)
        }
    }

    const loadUsers = async () => {
        setLoading(true)
        const data = await fetchUsers()
        setUsers(data)
        setLoading(false)
    }

    const handleClubChange = async (userId: string, clubId: string) => {
        if (!confirm('Move user to this club?')) return
        try {
            await updateUserRole(userId, undefined, clubId)
            // Optimistic
            setUsers(users.map(u => u.id === userId ? { ...u, club_id: clubId } : u))
        } catch (e) { }
    }

    const handleTeamChange = async (userId: string, teamId: string) => {
        const teamName = teams.find(t => t.id === teamId)?.name || 'None'
        if (!confirm(`Assign user to team '${teamName}'?`)) return

        await assignUserToTeam(userId, teamId || null)
        setUserTeams(prev => ({ ...prev, [userId]: teamId }))
    }

    const handleCreateUser = async (e: React.FormEvent) => {
        e.preventDefault()
        setCreating(true)
        try {
            const { data: { session } } = await supabase.auth.getSession()
            if (!session) return

            const res = await fetch('/api/admin/create-user', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...newUser, creatorId: session.user.id })
            })
            const data = await res.json()
            if (!res.ok) throw new Error(data.error)

            alert('User Created Successfully!')
            setNewUser({ email: '', password: '', fullName: '', role: 'member' })
            loadUsers() // Refresh list
        } catch (error: any) {
            alert('Error creating user: ' + error.message)
        } finally {
            setCreating(false)
        }
    }

    const handleRoleChange = async (userId: string, newRole: string) => {
        if (!confirm(`Change this user's role to ${newRole}?`)) return

        try {
            await updateUserRole(userId, newRole)
            // Optimistic update
            setUsers(users.map(u => u.id === userId ? { ...u, role: newRole } : u))
        } catch (e) {
            // Error handled in store
        }
    }

    const content = (
        <div className={`${embedded ? 'h-full flex flex-col' : 'bg-slate-800 rounded-xl p-6 w-full max-w-3xl shadow-2xl border border-slate-700 flex flex-col max-h-[90vh]'}`}>
            {!embedded && (
                <div className="flex justify-between items-center mb-6">
                    <div>
                        <h2 className="text-2xl font-bold text-white">User Management</h2>
                        <span className="text-purple-400 text-sm font-bold uppercase tracking-wider">
                            Club: {useStore.getState().clubName || 'Unknown'}
                        </span>
                    </div>
                    <button onClick={onClose} className="text-slate-400 hover:text-white">✕</button>
                </div>
            )}

            {/* Create User Form */}
            <form onSubmit={handleCreateUser} className="mb-6 bg-slate-700/50 p-4 rounded-lg border border-slate-600">
                <h3 className="text-white font-bold mb-3 text-sm uppercase tracking-wider">Create New User</h3>
                {/* ... User Inputs ... */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                    <input
                        type="text"
                        placeholder="Full Name"
                        required
                        className="bg-slate-900 border border-slate-600 rounded px-3 py-2 text-white text-sm"
                        value={newUser.fullName}
                        onChange={e => setNewUser({ ...newUser, fullName: e.target.value })}
                    />
                    <input
                        type="email"
                        placeholder="Email"
                        required
                        className="bg-slate-900 border border-slate-600 rounded px-3 py-2 text-white text-sm"
                        value={newUser.email}
                        onChange={e => setNewUser({ ...newUser, email: e.target.value })}
                    />
                    <input
                        type="password"
                        placeholder="Password (min 6 chars)"
                        required
                        minLength={6}
                        className="bg-slate-900 border border-slate-600 rounded px-3 py-2 text-white text-sm"
                        value={newUser.password}
                        onChange={e => setNewUser({ ...newUser, password: e.target.value })}
                    />
                    <select
                        className="bg-slate-900 border border-slate-600 rounded px-3 py-2 text-white text-sm"
                        value={newUser.role}
                        onChange={e => setNewUser({ ...newUser, role: e.target.value })}
                    >
                        {useStore.getState().userRole === 'super_admin' && <option value="super_admin">Super Admin</option>}
                        <option value="club_leader">Club Leader</option>
                        <option value="trainer">Trainer</option>
                        <option value="parent">Parent</option>
                        <option value="member">Member</option>
                    </select>
                </div>
                <button
                    type="submit"
                    disabled={creating}
                    className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-2 rounded transition-colors disabled:opacity-50"
                >
                    {creating ? 'Creating...' : '+ Create User'}
                </button>
            </form>

            {/* Super Admin: Create Club Section */}
            {useStore.getState().userRole === 'super_admin' && (
                <div className="mb-6 bg-purple-900/20 p-4 rounded-lg border border-purple-500/30">
                    <h3 className="text-purple-300 font-bold mb-3 text-sm uppercase tracking-wider">Add New Club</h3>
                    <div className="flex gap-2">
                        <input
                            type="text"
                            placeholder="Club Name (e.g. NRC Tiger)"
                            className="bg-slate-900 border border-slate-600 rounded px-3 py-2 text-white text-sm flex-1 outline-none focus:border-purple-500"
                            onKeyDown={async (e) => {
                                if (e.key === 'Enter') {
                                    const val = e.currentTarget.value.trim()
                                    if (val) {
                                        await useStore.getState().createClub(val)
                                        e.currentTarget.value = ''
                                    }
                                }
                            }}
                            id="newClubInput"
                        />
                        <button
                            onClick={async () => {
                                const input = document.getElementById('newClubInput') as HTMLInputElement
                                if (input && input.value.trim()) {
                                    await useStore.getState().createClub(input.value.trim())
                                    input.value = ''
                                }
                            }}
                            className="px-4 py-2 bg-purple-600 text-white rounded font-bold hover:bg-purple-700 text-sm"
                        >
                            + Add Club
                        </button>
                    </div>
                </div>
            )}

            <div className="overflow-y-auto flex-1">
                {loading ? (
                    <div className="text-center text-slate-400 py-8">Loading users...</div>
                ) : (
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="border-b border-slate-700 text-slate-400 text-sm uppercase">
                                <th className="p-3">Email</th>
                                <th className="p-3">Name</th>
                                <th className="p-3">Role</th>
                                <th className="p-3">Team</th>
                                {useStore.getState().userRole === 'super_admin' && <th className="p-3">Club</th>}
                                {useStore.getState().userRole === 'super_admin' && <th className="p-3"></th>}
                            </tr>
                        </thead>
                        <tbody>
                            {users.map(user => (
                                <tr key={user.id} className="border-b border-slate-700/50 hover:bg-slate-700/30">
                                    <td className="p-3 text-white">{user.email}</td>
                                    <td className="p-3 text-slate-300">{user.full_name || '-'}</td>
                                    <td className="p-3">
                                        <select
                                            value={user.role || 'member'}
                                            onChange={(e) => handleRoleChange(user.id, e.target.value)}
                                            className={`bg-slate-900 border border-slate-600 rounded px-2 py-1 text-sm focus:outline-none focus:border-blue-500
                                                    ${user.role === 'trainer' ? 'text-purple-400 font-bold' :
                                                    user.role === 'parent' ? 'text-green-400' : 'text-slate-400'}
                                                `}
                                        >
                                            {useStore.getState().userRole === 'super_admin' && <option value="super_admin">Super Admin</option>}
                                            <option value="club_leader">Club Leader</option>
                                            <option value="trainer">Trainer</option>
                                            <option value="parent">Parent</option>
                                            <option value="member">Member</option>
                                        </select>
                                    </td>
                                    <td className="p-3">
                                        {/* Team Selector - Filtered by User's Club */}
                                        <select
                                            value={userTeams[user.id] || ''}
                                            onChange={(e) => handleTeamChange(user.id, e.target.value)}
                                            className="bg-slate-900 border border-slate-600 rounded px-2 py-1 text-sm text-blue-300 focus:outline-none focus:border-blue-500"
                                        >
                                            <option value="">- No Team -</option>
                                            {teams
                                                .filter(team => !user.club_id || team.club_id === user.club_id)
                                                .map(team => (
                                                    <option key={team.id} value={team.id}>{team.name}</option>
                                                ))
                                            }
                                        </select>
                                    </td>
                                    {useStore.getState().userRole === 'super_admin' && (
                                        <td className="p-3">
                                            <select
                                                value={user.club_id || ''}
                                                onChange={(e) => handleClubChange(user.id, e.target.value)}
                                                className="bg-slate-900 border border-slate-600 rounded px-2 py-1 text-sm text-slate-300 focus:outline-none focus:border-blue-500 max-w-[150px]"
                                            >
                                                {useStore.getState().clubs.map(club => (
                                                    <option key={club.id} value={club.id}>{club.name}</option>
                                                ))}
                                            </select>
                                        </td>
                                    )}
                                    {useStore.getState().userRole === 'super_admin' && (
                                        <td className="p-3 text-right">
                                            <button
                                                onClick={async () => {
                                                    if (confirm('Are you sure you want to PERMANENTLY delete this user? This cannot be undone.')) {
                                                        await useStore.getState().deleteUser(user.id)
                                                    }
                                                }}
                                                className="text-red-500 hover:text-red-400 font-bold px-2"
                                                title="Delete User"
                                            >
                                                ✕
                                            </button>
                                        </td>
                                    )}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

        </div>
    )

    if (embedded) return content

    return (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex justify-center items-center z-50 p-4">
            {content}
        </div>
    )
}
