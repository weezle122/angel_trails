import React, { useRef, useEffect } from 'react'
import { Circle, Group, Text } from 'react-konva'
import { KonvaEventObject } from 'konva/lib/Node'
import Konva from 'konva'
import { MAT_WIDTH, MAT_HEIGHT } from '@/lib/constants'

interface PerformerTokenProps {
    id: string
    x: number
    y: number
    color: string
    name: string
    size?: number
    innerLabel?: string
    onDragEnd: (id: string, x: number, y: number) => void
    onSelect?: (id: string) => void
    draggable?: boolean
}

export default function PerformerToken({ id, x, y, color, name, size = 10, innerLabel, onDragEnd, onSelect, draggable }: PerformerTokenProps) {
    const shapeRef = useRef<Konva.Group>(null)
    const isDragging = useRef(false)
    const isFirstRender = useRef(true)

    // Handle Position Updates (Mount & Prop Changes)
    useEffect(() => {
        if (!shapeRef.current) return

        // 1. Initial Render: Snap to position immediately
        if (isFirstRender.current) {
            shapeRef.current.position({ x, y })
            isFirstRender.current = false
            return
        }

        // 2. Dragging: Ignore prop updates (avoids fighting with user)
        if (isDragging.current) {
            return
        }

        // 3. Prop Change (Timeline switch or Snap adjustment): Animate
        // Stop any ongoing tweens
        shapeRef.current.to({
            x: x,
            y: y,
            duration: 1.5,
            easing: Konva.Easings.EaseInOut
        })

    }, [x, y])

    const handleDragStart = () => {
        isDragging.current = true
    }

    const handleDragEnd = (e: KonvaEventObject<DragEvent>) => {
        isDragging.current = false
        const stage = e.target.getStage()
        if (!stage) return

        let newX = e.target.x()
        let newY = e.target.y()

        // No Snapping - Free Placement
        // Just Clamp to stage boundaries
        // Width 800, padding 20
        newX = Math.max(20, Math.min(newX, MAT_WIDTH - 20))
        newY = Math.max(20, Math.min(newY, MAT_HEIGHT - 20))

        // Trigger store update. 
        onDragEnd(id, newX, newY)
    }

    return (
        <Group
            ref={shapeRef}
            draggable={draggable}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            onClick={() => onSelect && onSelect(id)}
            onTap={() => onSelect && onSelect(id)}
        >
            <Circle
                radius={size}
                fill={color}
                stroke="white"
                strokeWidth={2}
                shadowColor="black"
                shadowBlur={5}
                shadowOpacity={0.3}
            />
            {/* Inner Number */}
            <Text
                text={innerLabel}
                width={size * 2}
                height={size * 2}
                x={-size}
                y={-size}
                align="center"
                verticalAlign="middle"
                fontSize={Math.max(10, size * 1.2)}
                fontStyle="bold"
                fill="white"
                shadowColor="black"
                shadowBlur={2}
                shadowOpacity={0.5}
            />

            {/* Name Label (Below) */}
            <Text
                text={name}
                fontSize={12}
                fontStyle="bold"
                fill="white"
                align="center"
                verticalAlign="middle"
                width={size * 4} // Wide clear space
                offsetX={size * 2} // Center horizontally (half of width)
                y={size + 5} // Position below the circle with 5px padding
            />
        </Group>
    )
}
