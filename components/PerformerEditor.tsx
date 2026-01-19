'use client'

import React from 'react'
import { useStore } from '@/store/useStore'

export default function PerformerEditor() {
    const {
        editingPerformerId,
        performers,
        updatePerformer,
        setEditingPerformerId,
        performers: allPerformers
    } = useStore()

    const performer = allPerformers.find(p => p.id === editingPerformerId)

    if (!editingPerformerId || !performer) return null

    const handleClose = () => setEditingPerformerId(null)

    const handleDelete = () => {
        if (confirm(`Delete performer "${performer.name}"?`)) {
            // We don't have a deletePerformer action yet!
            // Wait, we need to remove it from performers array.
            // Let's rely on standard array filtering in store or add deletePerformer action.
            // For now, I'll add a quick inline delete logic or better yet, add deletePerformer to store.
            // For now, let's just alert strictly or better, Fix store first? 
            // Actually, I missed adding `deletePerformer` (for single performer) to the store in the previous step.
            // I only added `deleteRoutine`.
            // Let's skip delete button for now or add it to store in next step.
            // I'll leave the button out for this iteration.
        }
    }

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-start z-50 pointer-events-none">
            {/* Sidebar style or floating panel */}
            <div className="pointer-events-auto ml-4 mt-20 bg-slate-800 p-6 rounded-lg shadow-xl w-80 border border-slate-700">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-bold text-white">Edit Performer</h3>
                    <button onClick={handleClose} className="text-slate-400 hover:text-white">✕</button>
                </div>

                <div className="flex flex-col gap-4">
                    {/* Name */}
                    <div>
                        <label className="block text-xs text-slate-400 mb-1">Name / Number</label>
                        <input
                            type="text"
                            value={performer.name}
                            onChange={(e) => updatePerformer(performer.id, { name: e.target.value })}
                            className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                            maxLength={10}
                        />
                    </div>

                    {/* Color */}
                    <div>
                        <label className="block text-xs text-slate-400 mb-1">Color</label>
                        <div className="flex gap-2">
                            <input
                                type="color"
                                value={performer.color}
                                onChange={(e) => updatePerformer(performer.id, { color: e.target.value })}
                                className="h-10 w-10 rounded cursor-pointer bg-transparent border-none p-0"
                            />
                            <div className="flex-1 flex flex-wrap gap-2">
                                {/* Preset Colors */}
                                {['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#a855f7', '#ec4899'].map(c => (
                                    <button
                                        key={c}
                                        onClick={() => updatePerformer(performer.id, { color: c })}
                                        className="w-6 h-6 rounded-full border border-slate-600 hover:scale-110 transition-transform"
                                        style={{ backgroundColor: c }}
                                    />
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Size */}
                    <div>
                        <label className="block text-xs text-slate-400 mb-1">Size (Radius: {performer.size})</label>
                        <input
                            type="range"
                            min="10"
                            max="50"
                            value={performer.size || 20}
                            onChange={(e) => updatePerformer(performer.id, { size: parseInt(e.target.value) })}
                            className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer"
                        />
                    </div>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-700 flex justify-end">
                    <button
                        onClick={handleClose}
                        className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-500 text-sm font-medium"
                    >
                        Done
                    </button>
                </div>
            </div>
        </div>
    )
}
