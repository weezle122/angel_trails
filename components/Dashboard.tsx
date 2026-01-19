
import React, { useEffect, useState } from 'react'
import { useStore } from '@/store/useStore'

interface DashboardProps {
    onOpenRoutine: (id: string) => void
    onNewRoutine: () => void
}

export default function Dashboard({ onOpenRoutine, onNewRoutine }: DashboardProps) {
    const { loadRoutineList, userRole } = useStore()
    const [routines, setRoutines] = useState<any[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        const fetch = async () => {
            setLoading(true)
            const data = await loadRoutineList()
            setRoutines(data)
            setLoading(false)
        }
        fetch()
    }, [])

    return (
        <div className="w-full max-w-6xl mx-auto p-4 sm:p-8">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-4xl font-bold text-blue-500 tracking-wider mb-2">ANGEL TRAILS</h1>
                    <p className="text-slate-400">
                        {useStore.getState().clubName && <span className="text-pink-400 font-bold mr-2">{useStore.getState().clubName}</span>}
                        Select a choreography or start a new one.
                    </p>
                </div>
                {/* User Role Badge */}
                {userRole && (
                    <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide
                        ${userRole === 'club_leader' ? 'bg-purple-600 text-white border border-purple-400' :
                            userRole === 'trainer' ? 'bg-pink-600 text-white' : 'bg-slate-700 text-slate-300'}
                    `}>
                        {userRole.replace('_', ' ')}
                    </span>
                )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {/* New Routine Card */}
                <button
                    onClick={onNewRoutine}
                    className="group relative flex flex-col items-center justify-center h-48 rounded-xl border-2 border-dashed border-slate-600 hover:border-blue-500 hover:bg-slate-800/50 transition-all gap-4"
                >
                    <div className="w-16 h-16 rounded-full bg-slate-700/50 group-hover:bg-blue-600/20 flex items-center justify-center transition-colors">
                        <span className="text-3xl text-slate-400 group-hover:text-blue-500 pb-1">+</span>
                    </div>
                    <span className="text-slate-400 group-hover:text-blue-400 font-bold">Create New Routine</span>
                </button>

                {/* Routine Cards */}
                {loading ? (
                    [1, 2, 3].map(i => (
                        <div key={i} className="h-48 rounded-xl bg-slate-800/50 animate-pulse" />
                    ))
                ) : routines.map(routine => (
                    <button
                        key={routine.id}
                        onClick={() => onOpenRoutine(routine.id)}
                        className="group relative flex flex-col h-48 rounded-xl bg-slate-800 border border-slate-700 hover:border-blue-500/50 hover:bg-slate-700/80 transition-all overflow-hidden text-left"
                    >
                        {/* Fake "Snapshot" Visualization - Random Gradient or Pattern */}
                        <div className="h-28 w-full bg-gradient-to-br from-slate-700 to-slate-800 relative p-3">
                            <div className="absolute top-2 right-2">
                                {routine.is_shared && <span className="text-green-400 text-xs bg-green-900/50 px-2 py-0.5 rounded border border-green-700/50">Shared</span>}
                            </div>
                            {/* Abstract Dots for visual flair */}
                            <div className="flex gap-1 opacity-20">
                                <div className="w-2 h-2 rounded-full bg-white" />
                                <div className="w-2 h-2 rounded-full bg-white" />
                                <div className="w-2 h-2 rounded-full bg-white" />
                            </div>
                        </div>

                        <div className="p-4 flex-1 flex flex-col justify-center">
                            <h3 className="font-bold text-white text-lg truncate w-full group-hover:text-blue-400 transition-colors">
                                {routine.name || 'Untitled Routine'}
                            </h3>
                            <p className="text-xs text-slate-500 mt-1">
                                Last updated: {new Date(routine.updated_at).toLocaleDateString()}
                            </p>
                        </div>
                    </button>
                ))}
            </div>

            {!loading && routines.length === 0 && (
                <div className="text-center text-slate-500 mt-12 italic">
                    No saved routines found. Start a new one!
                </div>
            )}
        </div>
    )
}
