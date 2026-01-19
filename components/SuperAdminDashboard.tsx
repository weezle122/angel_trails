
import React, { useState, useEffect } from 'react'
import { useStore } from '@/store/useStore'
import AdminUserList from './AdminUserList' // Reuse the User List logic? 
import VisibilityTab from './VisibilityTab'

export default function SuperAdminDashboard({ onClose }: { onClose: () => void }) {
    const [activeTab, setActiveTab] = useState<'users' | 'clubs' | 'teams' | 'permissions' | 'visibility'>('users')
    const { clubs, fetchClubs, fetchTeams, teams, saveTeam, deleteTeam, userRole } = useStore()

    // Local state for UI
    const [expandedClubId, setExpandedClubId] = useState<string | null>(null)
    const [newTeamName, setNewTeamName] = useState('')
    const [selectedClubForTeam, setSelectedClubForTeam] = useState('')

    // ... rest of state ...

    // ... useEffect ...

    // ... logic ...

    const handleCreateTeam = async () => {
        if (!newTeamName || !selectedClubForTeam) {
            alert('Please enter a name and select a club.')
            return
        }
        await saveTeam(newTeamName, [], {}, undefined, selectedClubForTeam)
        setNewTeamName('')
        fetchTeams()
    }

    const handleDeleteTeam = async (id: string) => {
        if (confirm('Delete this team?')) {
            await deleteTeam(id)
            fetchTeams()
        }
    }

    return (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-md flex justify-center items-center z-50 p-4">
            <div className="bg-slate-900 rounded-2xl w-full max-w-6xl h-[90vh] shadow-2xl border border-slate-700 flex flex-col overflow-hidden">

                {/* Header */}
                <div className="bg-slate-800 p-6 flex justify-between items-center border-b border-slate-700">
                    <div>
                        <h1 className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-red-500 to-purple-600 uppercase tracking-widest">
                            Super Admin Console
                        </h1>
                        <p className="text-slate-400 text-sm">System-wide Management</p>
                    </div>
                    <div className="flex gap-2">
                        <button onClick={onClose} className="bg-slate-700 hover:bg-slate-600 text-white px-4 py-2 rounded">
                            Close Console
                        </button>
                        <button onClick={onClose} className="text-slate-400 hover:text-white px-2">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>
                </div>

                {/* Tabs */}
                <div className="flex bg-slate-800/50 border-b border-slate-700">
                    <button onClick={() => setActiveTab('users')} className={`flex-1 py-4 text-sm font-bold uppercase tracking-wider transition-colors ${activeTab === 'users' ? 'bg-slate-700 text-white border-b-2 border-red-500' : 'text-slate-400 hover:text-white'}`}>Users & Roles</button>
                    <button onClick={() => setActiveTab('clubs')} className={`flex-1 py-4 text-sm font-bold uppercase tracking-wider transition-colors ${activeTab === 'clubs' ? 'bg-slate-700 text-white border-b-2 border-purple-500' : 'text-slate-400 hover:text-white'}`}>Clubs</button>
                    <button onClick={() => setActiveTab('teams')} className={`flex-1 py-4 text-sm font-bold uppercase tracking-wider transition-colors ${activeTab === 'teams' ? 'bg-slate-700 text-white border-b-2 border-green-500' : 'text-slate-400 hover:text-white'}`}>Teams</button>
                    <button onClick={() => setActiveTab('permissions')} className={`flex-1 py-4 text-sm font-bold uppercase tracking-wider transition-colors ${activeTab === 'permissions' ? 'bg-slate-700 text-white border-b-2 border-orange-500' : 'text-slate-400 hover:text-white'}`}>Permissions</button>
                    <button onClick={() => setActiveTab('visibility')} className={`flex-1 py-4 text-sm font-bold uppercase tracking-wider transition-colors ${activeTab === 'visibility' ? 'bg-slate-700 text-white border-b-2 border-blue-500' : 'text-slate-400 hover:text-white'}`}>Visibility</button>
                </div>


                {/* Content */}
                <div className="flex-1 overflow-y-auto p-6 bg-slate-900">

                    {/* USERS TAB */}
                    {activeTab === 'users' && (
                        <div className="h-full flex flex-col">
                            <p className="text-slate-400 mb-4">
                                Use the User List to manage global users, assign them to clubs, and update roles.
                            </p>
                            <div className="bg-slate-800 p-8 rounded-xl border border-slate-700 text-center">
                                <h3 className="text-xl text-white mb-4">User Management Module</h3>
                                <p className="text-slate-400 mb-6">Manage specific user accounts, password resets, and role assignments.</p>
                                <AdminUserList onClose={() => { }} embedded={true} />
                            </div>
                        </div>
                    )}

                    {/* CLUBS TAB */}
                    {activeTab === 'clubs' && (
                        <div>
                            <div className="flex justify-between items-center mb-6">
                                <h2 className="text-2xl text-white font-bold">Registered Clubs</h2>
                                <div className="bg-slate-800 p-2 rounded flex gap-2">
                                    <input
                                        type="text"
                                        placeholder="New Club Name"
                                        id="dashClubInput"
                                        className="bg-slate-900 border border-slate-600 text-white px-3 py-1 rounded"
                                    />
                                    <button
                                        onClick={() => {
                                            const el = document.getElementById('dashClubInput') as HTMLInputElement
                                            if (el.value) { useStore.getState().createClub(el.value); el.value = ''; }
                                        }}
                                        className="bg-purple-600 text-white px-4 py-1 rounded font-bold hover:bg-purple-500"
                                    >
                                        + Create
                                    </button>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {clubs.map(club => {
                                    const clubTeams = teams.filter(t => t.club_id === club.id)
                                    const isExpanded = expandedClubId === club.id

                                    return (
                                        <div key={club.id} className="bg-slate-800 p-6 rounded-xl border border-slate-700 shadow-lg transition-all">
                                            <div className="flex justify-between items-start mb-4">
                                                <div>
                                                    <h3 className="text-xl text-white font-bold mb-1">{club.name}</h3>
                                                    <p className="text-xs text-slate-500 uppercase tracking-widest">{club.id}</p>
                                                </div>
                                                <div className="flex flex-col gap-2">
                                                    <button
                                                        onClick={() => setExpandedClubId(isExpanded ? null : club.id)}
                                                        className={`text-xs font-bold px-3 py-1 rounded transition-colors ${isExpanded ? 'bg-blue-600 text-white' : 'bg-slate-700 text-blue-400 hover:bg-slate-600'}`}
                                                    >
                                                        {isExpanded ? 'Hide Teams' : 'View Teams'}
                                                    </button>
                                                </div>
                                            </div>

                                            {isExpanded && (
                                                <div className="mt-4 bg-slate-900/50 rounded p-4 border border-slate-700/50">
                                                    <h4 className="text-sm font-bold text-slate-300 mb-2 uppercase tracking-wider">TEAMS ({clubTeams.length})</h4>
                                                    {clubTeams.length === 0 ? (
                                                        <p className="text-slate-500 text-sm italic">No teams in this club.</p>
                                                    ) : (
                                                        <ul className="space-y-1">
                                                            {clubTeams.map(t => (
                                                                <li key={t.id} className="text-sm text-slate-400 flex justify-between">
                                                                    <span>• {t.name}</span>
                                                                    <span className="text-xs text-slate-600">{t.members?.length || 0} members</span>
                                                                </li>
                                                            ))}
                                                        </ul>
                                                    )}
                                                </div>
                                            )}

                                            <div className="mt-4 flex gap-2 pt-4 border-t border-slate-700/50">
                                                <button className="text-sm bg-slate-700 text-slate-300 px-3 py-1 rounded hover:bg-slate-600">Edit Name</button>
                                                <button className="text-sm border border-red-500/30 text-red-500 px-3 py-1 rounded hover:bg-red-900/20">Delete</button>
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        </div>
                    )}

                    {/* TEAMS TAB */}
                    {activeTab === 'teams' && (
                        <div>
                            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
                                <div>
                                    <h2 className="text-2xl text-white font-bold">Team Management</h2>
                                    <p className="text-slate-400 text-sm">Create and assign teams to specific clubs.</p>
                                </div>
                                <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 flex flex-col gap-3">
                                    <h4 className="text-green-400 font-bold text-xs uppercase">Create New Team</h4>
                                    <div className="flex gap-2">
                                        <select
                                            value={selectedClubForTeam}
                                            onChange={e => setSelectedClubForTeam(e.target.value)}
                                            className="bg-slate-900 border border-slate-600 text-white px-3 py-2 rounded text-sm outline-none focus:border-green-500"
                                        >
                                            <option value="">-- Select Club --</option>
                                            {clubs.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                        </select>
                                        <input
                                            type="text"
                                            placeholder="Team Name"
                                            value={newTeamName}
                                            onChange={e => setNewTeamName(e.target.value)}
                                            className="bg-slate-900 border border-slate-600 text-white px-3 py-2 rounded text-sm outline-none focus:border-green-500"
                                        />
                                        <button
                                            onClick={handleCreateTeam}
                                            className="bg-green-600 text-white px-4 py-2 rounded font-bold hover:bg-green-500 text-sm"
                                        >
                                            + Create
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {/* Teams Accordion List */}
                            <div className="space-y-4">
                                {clubs.map(club => {
                                    const clubTeams = teams.filter(t => t.club_id === club.id)
                                    const isExpanded = expandedClubId === club.id

                                    return (
                                        <div key={club.id} className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
                                            {/* Accordion Header */}
                                            <div
                                                onClick={() => setExpandedClubId(isExpanded ? null : club.id)}
                                                className="p-4 flex justify-between items-center cursor-pointer hover:bg-slate-700/50 transition-colors"
                                            >
                                                <div className="flex items-center gap-3">
                                                    <span className={`transform transition-transform ${isExpanded ? 'rotate-90' : ''} text-slate-400`}>▶</span>
                                                    <h3 className="text-lg text-white font-bold">{club.name}</h3>
                                                    <span className="text-xs bg-slate-700 text-slate-300 px-2 py-0.5 rounded-full">{clubTeams.length} Teams</span>
                                                </div>
                                            </div>

                                            {/* Expanded Content */}
                                            {isExpanded && (
                                                <div className="border-t border-slate-700 bg-slate-900/30 p-4">
                                                    {clubTeams.length === 0 ? (
                                                        <p className="text-slate-500 italic text-sm">No teams found in this club.</p>
                                                    ) : (
                                                        <div className="space-y-2">
                                                            {clubTeams.map(team => (
                                                                <div key={team.id} className="bg-slate-800/50 p-3 rounded border border-slate-700/50 flex justify-between items-center hover:bg-slate-700/50">
                                                                    <div className="flex items-center gap-3">
                                                                        <div className="h-2 w-2 rounded-full bg-green-500"></div>
                                                                        <span className="text-white font-medium">{team.name}</span>
                                                                    </div>
                                                                    <div className="flex items-center gap-4 text-sm text-slate-400">
                                                                        <span>{team.members?.length || 0} Members</span>
                                                                        <button
                                                                            onClick={(e) => {
                                                                                e.stopPropagation()
                                                                                handleDeleteTeam(team.id)
                                                                            }}
                                                                            className="text-red-500 hover:text-red-400 px-2"
                                                                        >
                                                                            Delete
                                                                        </button>
                                                                    </div>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    )
                                })}

                                {/* Handle Unassigned Teams (Legacy Support) */}
                                {teams.some(t => !t.club_id) && (
                                    <div className="bg-slate-800/50 rounded-xl border border-red-900/30 overflow-hidden">
                                        <div className="p-4 flex justify-between items-center">
                                            <div className="flex items-center gap-3">
                                                <h3 className="text-lg text-red-400 font-bold">Unassigned / Legacy Teams</h3>
                                                <span className="text-xs bg-red-900/20 text-red-400 px-2 py-0.5 rounded-full">{teams.filter(t => !t.club_id).length} Teams</span>
                                            </div>
                                        </div>
                                        <div className="p-4 border-t border-red-900/30">
                                            {teams.filter(t => !t.club_id).map(team => (
                                                <div key={team.id} className="bg-red-900/10 p-3 mb-2 rounded border border-red-900/20 flex justify-between items-center">
                                                    <span className="text-red-200">{team.name}</span>
                                                    <button onClick={() => handleDeleteTeam(team.id)} className="text-red-500 hover:text-red-400">Delete</button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                    {/* PERMISSIONS TAB */}
                    {activeTab === 'permissions' && <PermissionsTab />}

                    {/* VISIBILITY TAB */}
                    {activeTab === 'visibility' && <VisibilityTab />}
                </div>
            </div >
        </div >
    )
}

// Sub-component for Permissions to keep main component clean
function PermissionsTab() {
    const { permissions, fetchPermissions, updatePermission, addRole, teams, fetchTeams } = useStore()
    const [newRole, setNewRole] = useState('')

    useEffect(() => {
        fetchPermissions()
        fetchTeams()
    }, [])

    const roles = Object.keys(permissions).sort()

    // Explicit list to control order, but we can also dynamic check
    const permissionKeys = [
        { key: 'manage_users', label: 'Manage Users' },
        { key: 'manage_clubs', label: 'Manage Clubs' },
        { key: 'manage_teams', label: 'Manage Teams' },
        { key: 'create_routines', label: 'Create Routines' },
        { key: 'edit_all_routines', label: 'Edit All Routines' },
        { key: 'view_all_profiles', label: 'View All Profiles' },
        { key: 'view_shared_routines', label: 'View Shared Routines' },
    ]

    const handleAddRole = async () => {
        if (!newRole) return
        await addRole(newRole)
        setNewRole('')
    }

    const toggleTeam = (role: string, teamId: string, currentTeams: string[]) => {
        const isSelected = currentTeams.includes(teamId)
        let newTeams = []

        if (teamId === '*') {
            // If toggling wildcard, clear others
            newTeams = isSelected ? [] : ['*']
        } else {
            // If toggling specific team, remove wildcard if present
            newTeams = currentTeams.filter(t => t !== '*')
            if (isSelected) {
                newTeams = newTeams.filter(t => t !== teamId)
            } else {
                newTeams.push(teamId)
            }
        }

        updatePermission(role, 'allowed_teams', newTeams)
    }

    return (
        <div>
            <div className="mb-6 flex justify-between items-end">
                <div>
                    <h2 className="text-2xl text-white font-bold">Role Permissions & Scopes</h2>
                    <p className="text-slate-400 text-sm">Define what each role can do and what teams they can see.</p>
                </div>
                <div className="flex gap-2">
                    <input
                        type="text"
                        placeholder="New Role Name"
                        value={newRole}
                        onChange={e => setNewRole(e.target.value)}
                        className="bg-slate-800 border border-slate-600 text-white px-3 py-1 rounded text-sm outline-none focus:border-green-500"
                    />
                    <button
                        onClick={handleAddRole}
                        className="bg-green-600 hover:bg-green-500 text-white px-3 py-1 rounded text-sm font-bold"
                    >
                        + Add Role
                    </button>
                </div>
            </div>

            <div className="overflow-x-auto pb-20"> {/* Padding bottom for dropdowns */}
                <table className="w-full text-left border-collapse bg-slate-800 rounded-xl overflow-hidden shadow-xl">
                    <thead>
                        <tr className="bg-slate-700/50 text-slate-300 text-sm uppercase border-b border-slate-700">
                            <th className="p-4 border-r border-slate-700 min-w-[200px]">Permission / Role</th>
                            {roles.map(role => (
                                <th key={role} className="p-4 text-center border-r border-slate-700 min-w-[150px]">
                                    <div className="font-bold text-white">{role.replace('_', ' ')}</div>
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {/* Boolean Permissions */}
                        {permissionKeys.map(perm => (
                            <tr key={perm.key} className="border-b border-slate-700/50 hover:bg-slate-700/20 transition-colors">
                                <td className="p-4 font-medium text-white border-r border-slate-700">
                                    {perm.label}
                                </td>
                                {roles.map(role => {
                                    const isEnabled = permissions[role]?.[perm.key] === true
                                    return (
                                        <td key={role} className="p-4 text-center border-r border-slate-700">
                                            <input
                                                type="checkbox"
                                                checked={isEnabled}
                                                onChange={(e) => updatePermission(role, perm.key, e.target.checked)}
                                                className="w-5 h-5 rounded border-slate-600 bg-slate-900 text-green-500 focus:ring-green-500 cursor-pointer accent-green-500"
                                            />
                                        </td>
                                    )
                                })}
                            </tr>
                        ))}

                        {/* Allowed Teams (Complex Selector) */}
                        <tr className="border-b border-slate-700/50 hover:bg-slate-700/20 transition-colors bg-slate-900/30">
                            <td className="p-4 font-bold text-green-400 border-r border-slate-700 align-top">
                                Allowed Teams Scope
                                <p className="text-xs text-slate-500 font-normal mt-1">
                                    Which teams' shared routines can this role view?
                                </p>
                            </td>
                            {roles.map(role => {
                                const allowed = permissions[role]?.['allowed_teams'] || []
                                const isAll = allowed.includes('*')

                                return (
                                    <td key={role} className="p-4 border-r border-slate-700 align-top">
                                        <div className="flex flex-col gap-2 max-h-[200px] overflow-y-auto pr-2 custom-scrollbar">
                                            {/* Wildcard Option */}
                                            <label className="flex items-center gap-2 text-xs text-white cursor-pointer hover:bg-slate-800 p-1 rounded">
                                                <input
                                                    type="checkbox"
                                                    checked={isAll}
                                                    onChange={() => toggleTeam(role, '*', allowed)}
                                                    className="accent-purple-500"
                                                />
                                                <span className="font-bold text-purple-400">ALL TEAMS (Wildcard)</span>
                                            </label>

                                            <div className="h-px bg-slate-700 my-1"></div>

                                            {/* Individual Teams */}
                                            {teams.map(team => (
                                                <label key={team.id} className={`flex items-center gap-2 text-xs text-slate-300 cursor-pointer hover:bg-slate-800 p-1 rounded ${isAll ? 'opacity-50 pointer-events-none' : ''}`}>
                                                    <input
                                                        type="checkbox"
                                                        checked={allowed.includes(team.id)}
                                                        onChange={() => toggleTeam(role, team.id, allowed)}
                                                        className="accent-blue-500"
                                                    />
                                                    <span>{team.name}</span>
                                                </label>
                                            ))}
                                        </div>
                                    </td>
                                )
                            })}
                        </tr>
                    </tbody>
                </table>
            </div>

            <div className="mt-4 p-4 bg-orange-900/20 border border-orange-500/30 rounded-lg text-orange-200 text-sm">
                <strong>Note:</strong> Super Admins always have full access regardless of these settings. 'View Shared Routines' must be enabled for 'Allowed Teams' to take effect.
            </div>
        </div>
    )
}
