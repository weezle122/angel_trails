
import React, { useEffect, useState, useRef } from 'react'
import { Stage, Layer, Rect, Text, Line } from 'react-konva'
import { useStore } from '@/store/useStore'
import PerformerToken from './PerformerToken'
import { MAT_WIDTH, MAT_HEIGHT, MAT_STRIPS, STRIP_WIDTH } from '@/lib/constants'

export default function CheerMat() {
    const { performers, currentPositions, updatePosition, userRole } = useStore()
    const [mounted, setMounted] = useState(false)
    const [scale, setScale] = useState(1)
    const containerRef = useRef<HTMLDivElement>(null)

    // ... (rest of useEffects)

    const canEdit = userRole === 'trainer'


    useEffect(() => {
        setMounted(true)

        const handleResize = () => {
            if (containerRef.current) {
                const containerWidth = containerRef.current.offsetWidth
                // Scale down if container is smaller than Mat, otherwise 1
                const newScale = Math.min(containerWidth / MAT_WIDTH, 1)
                setScale(newScale)
            }
        }

        handleResize() // Initial check
        window.addEventListener('resize', handleResize)
        return () => window.removeEventListener('resize', handleResize)
    }, [])

    if (!mounted) return <div>Loading Canvas...</div>

    return (
        <div ref={containerRef} className="w-full flex justify-center border-4 border-gray-800 rounded-lg overflow-hidden shadow-2xl relative bg-gray-900">
            <Stage
                width={MAT_WIDTH * scale}
                height={MAT_HEIGHT * scale}
                scaleX={scale}
                scaleY={scale}
                className="bg-gray-200"
            >
                <Layer>
                    {/* Mat Background - Strips */}
                    {Array.from({ length: MAT_STRIPS }).map((_, i) => (
                        <Rect
                            key={i}
                            x={i * STRIP_WIDTH}
                            y={0}
                            width={STRIP_WIDTH}
                            height={MAT_HEIGHT}
                            fill="#3b82f6" // Tailwind blue-500
                            stroke="#1d4ed8" // Darker blue line
                            strokeWidth={1 / scale} // Keep lines consistent width visually if possible, or just let them scale
                        />
                    ))}

                    {/* Center X Mark */}
                    <Line
                        points={[
                            (MAT_WIDTH / 2) - 10, (MAT_HEIGHT / 2) - 10,
                            (MAT_WIDTH / 2) + 10, (MAT_HEIGHT / 2) + 10
                        ]}
                        stroke="white"
                        strokeWidth={4 / scale}
                        opacity={0.8}
                    />
                    <Line
                        points={[
                            (MAT_WIDTH / 2) + 10, (MAT_HEIGHT / 2) - 10,
                            (MAT_WIDTH / 2) - 10, (MAT_HEIGHT / 2) + 10
                        ]}
                        stroke="white"
                        strokeWidth={4 / scale}
                        opacity={0.8}
                    />
                </Layer>

                <Layer>
                    {/* Performers */}
                    {performers.map((p, i) => {
                        const pos = currentPositions[p.id] || { x: 50, y: 50 }
                        return (
                            <PerformerToken
                                key={p.id}
                                id={p.id}
                                name={p.name}
                                color={p.color}
                                innerLabel={(i + 1).toString()}
                                size={p.size || 10}
                                x={pos.x}
                                y={pos.y}
                                onDragEnd={(id, x, y) => {
                                    if (canEdit) updatePosition(id, { x, y })
                                }}
                                onSelect={(id) => canEdit && useStore.getState().setEditingPerformerId(id)}
                                draggable={canEdit}
                            />
                        )
                    })}
                </Layer>
            </Stage>

            {/* Front Label (Outside Stage) */}
            <div className="absolute bottom-2 left-0 right-0 text-center pointer-events-none">
                <span className="text-white/50 font-bold text-xl uppercase tracking-widest drop-shadow-md" style={{ fontSize: `${20 * scale}px` }}>FRONT</span>
            </div>
        </div>
    )
}
