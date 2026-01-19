import React, { useEffect, useState } from 'react'
import { useStore } from '@/store/useStore'

export default function LoadModal({ onClose, onLoad }: { onClose: () => void, onLoad: (id: string) => void }) {
    const { loadRoutineList, deleteRoutine, userRole } = useStore()
    const [routines, setRoutines] = useState<any[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        loadRoutineList().then(data => {
            setRoutines(data)
            setLoading(false)
        })
    }, [])

    const handleDelete = async (e: React.MouseEvent, id: string) => {
        e.stopPropagation()
        if (confirm('Delete this routine?')) {
            await deleteRoutine(id)
            setRoutines(routines.filter(r => r.id !== id))
        }
    }

    return (
        <div className="fixed inset-0 bg-black/80 flex justify-center items-center z-50 p-4">
            <div className="bg-slate-800 p-6 rounded-xl w-full max-w-md max-h-[80vh] flex flex-col border border-slate-700 shadow-2xl">
                <div className="flex justify-between items-center mb-4 border-b border-slate-700 pb-2">
                    <h2 className="text-xl font-bold text-white">Load Routine</h2>
                    <button onClick={onClose} className="text-slate-400 hover:text-white">✕</button>
                </div>

                <div className="flex-1 overflow-y-auto">
                    {loading ? (
                        <div className="text-center text-slate-500 py-4">Loading...</div>
                    ) : routines.length === 0 ? (
                        <div className="text-center text-slate-500 py-4">No saved routines found.</div>
                    ) : (
                        <div className="space-y-2">
                            {routines.map(routine => (
                                <div
                                    key={routine.id}
                                    onClick={() => onLoad(routine.id)}
                                    className="p-3 bg-slate-700/50 hover:bg-slate-700 rounded-lg cursor-pointer flex justify-between items-center group transition-colors border border-transparent hover:border-blue-500/30"
                                >
                                    <div>
                                        <div className="font-bold text-white">{routine.name || 'Untitled'}</div>
                                        <div className="text-xs text-slate-400">
                                            <div className="flex gap-2 mb-1">
                                                <span>Owner: <span className="text-slate-300">{routine.profiles?.full_name || 'Unknown'}</span></span>
                                                {routine.teams?.name && <span>• Team: <span className="text-slate-300">{routine.teams.name}</span></span>}
                                            </div>
                                            {new Date(routine.updated_at).toLocaleDateString()}
                                            {routine.is_shared && <span className="ml-2 text-green-400 font-bold tracking-wider text-[10px] bg-green-900/30 px-1 rounded border border-green-800">SHARED</span>}
                                            {routine.is_public && <span className="ml-2 text-blue-400 font-bold tracking-wider text-[10px] bg-blue-900/30 px-1 rounded border border-blue-800">PUBLIC</span>}
                                        </div>
                                    </div>
                                    <button
                                        onClick={(e) => handleDelete(e, routine.id)}
                                        className="text-red-500/0 group-hover:text-red-500 hover:bg-red-900/20 p-1 rounded transition-all"
                                        title="Delete"
                                    >
                                        🗑️
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
