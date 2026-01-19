import React, { useEffect, useState } from 'react'
import { useStore } from '@/store/useStore'

export default function VisibilityTab() {
    const { clubs, fetchClubs, teams, fetchTeams, permissions, fetchPermissions, updatePermission } = useStore()

    const [selectedClubId, setSelectedClubId] = useState<string | null>(null)
    const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null)

    useEffect(() => {
        fetchClubs()
        fetchTeams()
        fetchPermissions()
    }, [])

    // Default to first club if not selected
    useEffect(() => {
        if (!selectedClubId && clubs.length > 0) {
            setSelectedClubId(clubs[0].id)
        }
    }, [clubs])

    const clubTeams = teams.filter(t => t.club_id === selectedClubId)
    const selectedTeam = teams.find(t => t.id === selectedTeamId)
    const roles = Object.keys(permissions).sort()

    const isWildcard = (role: string) => {
        const allowed = permissions[role]?.['allowed_teams'] || []
        return allowed.includes('*')
    }

    const hasAccess = (role: string, teamId: string) => {
        const allowed = permissions[role]?.['allowed_teams'] || []
        return allowed.includes(teamId)
    }

    const toggleAccess = async (role: string, teamId: string) => {
        const current = permissions[role]?.['allowed_teams'] || []
        // Don't touch wildcard here, it's a separate high-level switch in PermissionsTab
        if (current.includes('*')) return

        let newTeams = []
        if (current.includes(teamId)) {
            newTeams = current.filter((id: string) => id !== teamId)
        } else {
            newTeams = [...current, teamId]
        }

        await updatePermission(role, 'allowed_teams', newTeams)
    }

    return (
        <div className="flex flex-col h-full">
            <div className="mb-6">
                <h2 className="text-2xl text-white font-bold">Team Visibility Manager</h2>
                <p className="text-slate-400 text-sm">Control which roles can view shared routines from specific teams.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 h-[600px]">

                {/* 1. Club Selector */}
                <div className="md:col-span-3 bg-slate-800 rounded-xl p-4 border border-slate-700 overflow-y-auto">
                    <h3 className="text-purple-400 font-bold uppercase text-xs mb-3 tracking-wider">1. Select Club</h3>
                    <div className="space-y-2">
                        {clubs.map(club => (
                            <button
                                key={club.id}
                                onClick={() => { setSelectedClubId(club.id); setSelectedTeamId(null) }}
                                className={`w-full text-left px-3 py-2 rounded text-sm font-medium transition-colors
                                    ${selectedClubId === club.id
                                        ? 'bg-purple-600 text-white shadow-lg'
                                        : 'text-slate-400 hover:bg-slate-700 hover:text-white'
                                    }`}
                            >
                                {club.name}
                            </button>
                        ))}
                    </div>
                </div>

                {/* 2. Team Selector */}
                <div className="md:col-span-4 bg-slate-800 rounded-xl p-4 border border-slate-700 overflow-y-auto">
                    <h3 className="text-blue-400 font-bold uppercase text-xs mb-3 tracking-wider">2. Select Team</h3>
                    {clubTeams.length === 0 ? (
                        <div className="text-slate-500 text-sm italic">No teams in this club.</div>
                    ) : (
                        <div className="space-y-2">
                            {clubTeams.map(team => (
                                <button
                                    key={team.id}
                                    onClick={() => setSelectedTeamId(team.id)}
                                    className={`w-full text-left px-3 py-2 rounded text-sm font-medium transition-colors border
                                        ${selectedTeamId === team.id
                                            ? 'bg-blue-600 border-blue-500 text-white shadow-lg'
                                            : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                                        }`}
                                >
                                    {team.name}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                {/* 3. Permissions Matrix */}
                <div className="md:col-span-5 bg-slate-800 rounded-xl p-4 border border-slate-700 overflow-y-auto">
                    <h3 className="text-green-400 font-bold uppercase text-xs mb-3 tracking-wider">3. Access By Role</h3>

                    {!selectedTeam ? (
                        <div className="flex flex-col items-center justify-center h-40 text-slate-500 text-sm border-2 border-dashed border-slate-700 rounded-lg">
                            <span>Select a team to configure</span>
                        </div>
                    ) : (
                        <div className="space-y-1">
                            <div className="bg-slate-900/50 p-3 rounded-lg border border-slate-700 mb-4">
                                <div className="text-white font-bold text-lg">{selectedTeam.name}</div>
                                <div className="text-xs text-slate-400">Configuring visibility for this team</div>
                            </div>

                            {roles.map(role => {
                                const wild = isWildcard(role)
                                const active = hasAccess(role, selectedTeam.id)

                                return (
                                    <div key={role} className="flex items-center justify-between p-3 bg-slate-900 rounded border border-slate-700/50 hover:border-slate-600 transition-colors">
                                        <div className="flex flex-col">
                                            <span className="font-bold text-slate-200 capitalize">{role.replace('_', ' ')}</span>
                                            {wild ? (
                                                <span className="text-[10px] text-purple-400 font-bold uppercase">Global Club Access (*)</span>
                                            ) : (
                                                <span className="text-[10px] text-slate-500">Specific Access</span>
                                            )}
                                        </div>

                                        {wild ? (
                                            <span className="text-purple-500 font-bold text-xl px-2">✓</span>
                                        ) : (
                                            <div className="relative">
                                                <input
                                                    type="checkbox"
                                                    checked={active}
                                                    onChange={() => toggleAccess(role, selectedTeam.id)}
                                                    className="w-6 h-6 rounded border-slate-600 bg-slate-800 text-green-500 focus:ring-green-500 cursor-pointer accent-green-500"
                                                />
                                            </div>
                                        )}
                                    </div>
                                )
                            })}

                            <div className="mt-4 p-3 bg-blue-900/20 border border-blue-500/30 rounded text-xs text-blue-200">
                                <strong>Strict Access Control:</strong> Even if enabled here, a user must <strong>also be a member of {selectedTeam.name}</strong> to view its routines. This permission simply enables the <em>ability</em> to view shared routines for that role within the team.
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
