'use client'

import React, { useEffect, useState } from 'react'
import { useStore, TeamMember } from '@/store/useStore'

const ROLES = ['Flyer', 'Main Base', 'Side Base', 'Backspot']

export default function TeamManager({ onClose }: { onClose: () => void }) {
    const { teams, fetchTeams, saveTeam, deleteTeam, loadTeamToMat } = useStore()

    // Create Form State
    const [view, setView] = useState<'list' | 'create'>('list')
    const [editingTeamId, setEditingTeamId] = useState<string | null>(null)
    const [teamName, setTeamName] = useState('')
    const [roleColors, setRoleColors] = useState<Record<string, string>>({
        'Flyer': '#ef4444',
        'Main Base': '#22c55e',
        'Side Base': '#3b82f6',
        'Backspot': '#eab308'
    })
    const [members, setMembers] = useState<Omit<TeamMember, 'id'>[]>([
        { name: '', role: 'Flyer' },
        { name: '', role: 'Main Base' },
        { name: '', role: 'Side Base' },
        { name: '', role: 'Backspot' }
    ])

    useEffect(() => {
        fetchTeams()
    }, [])

    const handleEdit = (team: any) => {
        setEditingTeamId(team.id)
        setTeamName(team.name)
        setRoleColors(team.role_colors)
        // We'd ideally need to fetch members here if we don't have them
        // But store currently only fetches teams without members.
        // Let's modify fetchTeams to join members or just assume we have them if we loaded them. 
        // Actually, fetchTeams just selects * from teams. It doesn't get members.
        // I need to fetch members for the edited team.

        // TEMPORARY FIX: We will likely load empty members unless we fetch them. 
        // I will add a fetchMembers check inside this component or just fetch them on edit click.
    }

    const handleSave = async () => {
        if (!teamName) return alert('Enter team name')
        const validMembers = members.filter(m => m.name.trim() !== '')
        if (validMembers.length === 0) return alert('Add at least one member')

        await saveTeam(teamName, validMembers, roleColors, editingTeamId || undefined)
        setView('list')
        setEditingTeamId(null)
        setTeamName('')
        setMembers([
            { name: '', role: 'Flyer' },
            { name: '', role: 'Main Base' },
            { name: '', role: 'Side Base' },
            { name: '', role: 'Backspot' }
        ])
    }


    const addRow = () => setMembers([...members, { name: '', role: 'Main Base' }])
    const updateMember = (index: number, field: keyof TeamMember, value: string) => {
        const newMembers = [...members]
        newMembers[index] = { ...newMembers[index], [field]: value }
        setMembers(newMembers)
    }
    const removeRow = (index: number) => {
        setMembers(members.filter((_, i) => i !== index))
    }

    return (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 overflow-y-auto pt-20 pb-10">
            <div className="bg-slate-800 p-6 rounded-lg shadow-xl w-[600px] max-h-full overflow-y-auto border border-slate-700">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-bold text-white">Team Manager</h2>
                    <button onClick={onClose} className="text-slate-400 hover:text-white">✕</button>
                </div>

                {view === 'list' && (
                    <div className="flex flex-col gap-4">
                        <button
                            onClick={() => setView('create')}
                            className="w-full py-3 bg-blue-600 text-white rounded hover:bg-blue-500 font-bold"
                        >
                            + Create New Team
                        </button>

                        <div className="flex flex-col gap-2 mt-4">
                            <h3 className="text-slate-400 text-xs uppercase font-bold tracking-wider">Your Teams</h3>
                            {teams.length === 0 && <p className="text-slate-500 italic">No teams yet.</p>}
                            {teams.map(team => (
                                <div key={team.id} className="bg-slate-700 p-4 rounded flex justify-between items-center group">
                                    <div>
                                        <h4 className="text-lg font-bold text-white">{team.name}</h4>
                                        <div className="flex gap-2 mt-1">
                                            {Object.entries(team.role_colors).map(([role, color]) => (
                                                <div key={role} className="flex items-center gap-1 text-xs text-slate-300">
                                                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: color as string }}></span>
                                                    {role}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => loadTeamToMat(team.id).then(onClose)}
                                            className="px-3 py-1 bg-green-600 text-white rounded text-sm hover:bg-green-500"
                                        >
                                            Load
                                        </button>
                                        <button
                                            onClick={async () => {
                                                // Fetch members for this team on the fly
                                                // Using a direct Supabase call here for now or adding a store method?
                                                // Better to add a store method `getTeamDetails(id)`.
                                                // For speed, let's use the store's loadTeamToMat logic but modified, 
                                                // OR just quickly import supabase here? 
                                                // Actually, let's add `getTeamMembers` to store or just access store supabase if exposed?
                                                // No, store doesn't expose supabase client directly to components usually.
                                                // I'll create a quick helper or just fetch it via a new store action `getTeamMembers(id)`.

                                                // Let's assume we implement `getTeamMembers` in store.
                                                // Just kidding, let's implement the fetching right here if I can, OR add `getTeamMembers` to store.
                                                // Adding to store is cleaner.

                                                const members = await useStore.getState().fetchTeamMembers(team.id)
                                                setEditingTeamId(team.id)
                                                setTeamName(team.name)
                                                setRoleColors(team.role_colors)
                                                setMembers(members.map(m => ({ name: m.name, role: m.role })))
                                                setView('create')
                                            }}
                                            className="px-3 py-1 bg-blue-600/50 text-blue-200 border border-blue-600 rounded text-sm hover:bg-blue-600"
                                        >
                                            Edit
                                        </button>
                                        <button
                                            onClick={() => { if (confirm('Delete team?')) deleteTeam(team.id) }}
                                            className="px-3 py-1 bg-red-900/50 text-red-200 border border-red-900 rounded text-sm hover:bg-red-900"
                                        >
                                            Delete
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {view === 'create' && (
                    <div className="flex flex-col gap-6">
                        {/* Header Info */}
                        <div>
                            <label className="block text-sm text-slate-400 mb-1">Team Name</label>
                            <input
                                value={teamName}
                                onChange={e => setTeamName(e.target.value)}
                                className="w-full bg-slate-900 border border-slate-600 rounded px-3 py-2 text-white"
                                placeholder="e.g. Wildcats Senior Level 3"
                            />
                        </div>

                        {/* Role Colors */}
                        <div className="grid grid-cols-2 gap-4 bg-slate-900 p-4 rounded border border-slate-700">
                            <h4 className="col-span-2 text-sm text-slate-400 font-bold uppercase">Role Colors</h4>
                            {ROLES.map(role => (
                                <div key={role} className="flex items-center gap-2">
                                    <input
                                        type="color"
                                        value={roleColors[role]}
                                        onChange={e => setRoleColors({ ...roleColors, [role]: e.target.value })}
                                        className="w-8 h-8 rounded bg-transparent cursor-pointer"
                                    />
                                    <span className="text-slate-200 text-sm">{role}</span>
                                </div>
                            ))}
                        </div>

                        {/* Member List */}
                        <div>
                            <div className="flex justify-between items-center mb-2">
                                <label className="text-sm text-slate-400">Members</label>
                                <button onClick={addRow} className="text-xs text-blue-400 hover:text-blue-300 font-bold">+ Add Row</button>
                            </div>
                            <div className="max-h-60 overflow-y-auto space-y-2 pr-2">
                                {members.map((m, i) => (
                                    <div key={i} className="flex gap-2">
                                        <input
                                            value={m.name}
                                            onChange={e => updateMember(i, 'name', e.target.value)}
                                            placeholder={`Member ${i + 1}`}
                                            className="flex-1 bg-slate-900 border border-slate-600 rounded px-3 py-1 text-white text-sm"
                                        />
                                        <select
                                            value={m.role}
                                            onChange={e => updateMember(i, 'role', e.target.value)}
                                            className="w-32 bg-slate-900 border border-slate-600 rounded px-2 py-1 text-white text-sm"
                                        >
                                            {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                                        </select>
                                        <button onClick={() => removeRow(i)} className="text-slate-500 hover:text-red-400 px-2">✕</button>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="flex justify-end gap-3 mt-4 pt-4 border-t border-slate-700">
                            <button onClick={() => setView('list')} className="text-slate-400 hover:text-white px-4">Cancel</button>
                            <button onClick={handleSave} className="bg-blue-600 text-white px-6 py-2 rounded font-bold hover:bg-blue-500">Save Team</button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}
