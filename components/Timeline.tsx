
'use client'

import React, { useState, useEffect, useRef } from 'react'
import { useStore } from '@/store/useStore'
import { Plus, Play, Pause, Square } from 'lucide-react'
import { MAT_WIDTH, MAT_HEIGHT, MAT_STRIPS, STRIP_WIDTH } from '@/lib/constants'

export default function Timeline() {
    const { timeline, currentCount, setCurrentCount, saveKeyframe, performers } = useStore()
    const [isPlaying, setIsPlaying] = useState(false)
    const intervalRef = useRef<NodeJS.Timeout | null>(null)

    // Get all existing counts, sorted
    const counts = Object.keys(timeline).map(Number).sort((a, b) => a - b)
    const maxCount = counts[counts.length - 1] || 0

    const stopPlayback = () => {
        setIsPlaying(false)
        if (intervalRef.current) clearInterval(intervalRef.current)
    }

    useEffect(() => {
        if (isPlaying) {
            intervalRef.current = setInterval(() => {
                const state = useStore.getState()
                const current = state.currentCount

                // Recalculate max count from fresh state
                const counts = Object.keys(state.timeline).map(Number).sort((a, b) => a - b)
                const currentMax = counts[counts.length - 1] || 0

                const next = current + 1

                if (next > currentMax) {
                    stopPlayback()
                    setCurrentCount(1) // Loop back to start or just stop? "Playing through" implies stop or loop.
                } else {
                    setCurrentCount(next)
                }
            }, 2000)
        } else {
            if (intervalRef.current) clearInterval(intervalRef.current)
        }
        return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
    }, [isPlaying, setCurrentCount])


    const handleAddCount = () => {
        saveKeyframe()
        setCurrentCount(maxCount + 1)
    }

    const handleSelectCount = (c: number) => {
        stopPlayback()
        saveKeyframe() // Auto-save current state before leaving
        setCurrentCount(c)
    }

    const togglePlay = () => {
        setIsPlaying(!isPlaying)
    }

    return (
        <div className="w-full bg-slate-800 p-4 rounded-lg shadow-lg flex flex-col gap-2">
            <div className="flex justify-between items-center text-slate-300 text-sm mb-2">
                <div className="flex items-center gap-4">
                    <span className="font-bold tracking-wider">TIMELINE (8-COUNTS)</span>
                    <button
                        onClick={togglePlay}
                        className={`
                            flex items-center gap-2 px-3 py-1 rounded-full font-bold text-xs transition-colors
                            ${isPlaying
                                ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30'
                                : 'bg-green-500/20 text-green-400 hover:bg-green-500/30'
                            }
                        `}
                    >
                        {isPlaying ? <Pause size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" />}
                        {isPlaying ? 'PAUSE' : 'PLAY'}
                    </button>
                    {isPlaying && (
                        <button onClick={stopPlayback} className="text-slate-500 hover:text-slate-300">
                            <Square size={14} fill="currentColor" />
                        </button>
                    )}
                </div>
            </div>

            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-slate-600 scrollbar-track-transparent">
                {counts.map((c) => {
                    const positions = timeline[c] || {}
                    const isActive = currentCount === c

                    return (
                        <button
                            key={c}
                            onClick={() => handleSelectCount(c)}
                            className={`
                                flex-shrink-0 w-32 h-24 rounded-md overflow-hidden relative border-2 transition-all group
                                ${isActive ? 'border-blue-500 ring-2 ring-blue-500/50' : 'border-slate-600 opacity-70 hover:opacity-100 hover:border-slate-400'}
                            `}
                        >
                            {/* SVG Preview */}
                            <svg viewBox={`0 0 ${MAT_WIDTH} ${MAT_HEIGHT}`} className="w-full h-full bg-blue-900" xmlns="http://www.w3.org/2000/svg">
                                {/* Simple Grid Background (8 Strips) */}
                                {Array.from({ length: MAT_STRIPS }).map((_, i) => (
                                    <rect
                                        key={i}
                                        x={i * STRIP_WIDTH}
                                        y={0}
                                        width={STRIP_WIDTH}
                                        height={MAT_HEIGHT}
                                        fill={i % 2 === 0 ? '#1e3a8a' : '#172554'} // Alternating dark blues
                                        opacity={0.5}
                                    />
                                ))}

                                {/* Performers */}
                                {performers.map(p => {
                                    const pos = positions[p.id]
                                    if (!pos) return null

                                    // Scale size up slightly for visibility in thumbnail, or keep proportional
                                    // Default size is 10 (radius), so diameter 20. 
                                    // In 800x600 viewbox, 20 is small but visible. Let's multiply by 1.5 for clarity.
                                    return (
                                        <circle
                                            key={p.id}
                                            cx={pos.x}
                                            cy={pos.y}
                                            r={(p.size || 10) * 1.5}
                                            fill={p.color}
                                            stroke="white"
                                            strokeWidth={2}
                                        />
                                    )
                                })}
                            </svg>

                            {/* Label Overlay */}
                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                <span className={`text-2xl font-bold drop-shadow-md ${isActive ? 'text-white' : 'text-slate-300'}`}>
                                    {c}
                                </span>
                            </div>

                            {/* Active Indicator */}
                            {isActive && <div className="absolute bottom-0 left-0 right-0 h-1 bg-blue-500"></div>}
                        </button>
                    )
                })}

                <button
                    onClick={handleAddCount}
                    className="flex-shrink-0 w-32 h-24 rounded-md flex flex-col items-center justify-center border-2 border-dashed border-slate-600 text-slate-500 hover:text-white hover:border-slate-400 hover:bg-slate-700/50 transition-all"
                >
                    <Plus size={24} />
                    <span className="text-[10px] uppercase font-bold mt-1">New Count</span>
                </button>
            </div>
        </div>
    )
}
