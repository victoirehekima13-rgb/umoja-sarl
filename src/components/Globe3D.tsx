import { useRef, useEffect, useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'

interface Globe3DProps {
  className?: string
}

export function Globe3D({ className }: Globe3DProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [isReady, setIsReady] = useState(false)
  const animationFrameRef = useRef<number>()
  const rotationRef = useRef(0)

  const drawGlobe = useCallback((
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number
  ) => {
    const centerX = width / 2
    const centerY = height / 2
    const radius = Math.min(centerX, centerY) * 0.7

    const projectPoint = (
      lat: number,
      lng: number,
      rot: number
    ): { x: number; y: number; visible: boolean } => {
      const latRad = (lat * Math.PI) / 180
      const lngRad = ((lng + rot) * Math.PI) / 180
      const x = radius * Math.cos(latRad) * Math.sin(lngRad)
      const y = radius * Math.sin(latRad)
      const z = radius * Math.cos(latRad) * Math.cos(lngRad)
      return { x: centerX + x, y: centerY - y, visible: z > 0 }
    }

    const points = [
      { lat: 20, lng: 0, intensity: 0.9 },
      { lat: -10, lng: 30, intensity: 0.8 },
      { lat: 40, lng: -20, intensity: 0.85 },
      { lat: -30, lng: 60, intensity: 0.75 },
      { lat: 50, lng: 40, intensity: 0.8 },
      { lat: -20, lng: -40, intensity: 0.7 },
      { lat: 10, lng: 80, intensity: 0.85 },
      { lat: -40, lng: 20, intensity: 0.75 },
      { lat: 30, lng: -60, intensity: 0.8 },
      { lat: -5, lng: 100, intensity: 0.9 },
    ]

    ctx.clearRect(0, 0, width, height)

    // Globe background glow
    const gradient = ctx.createRadialGradient(centerX, centerY, radius * 0.3, centerX, centerY, radius)
    gradient.addColorStop(0, 'rgba(59, 130, 246, 0.15)')
    gradient.addColorStop(0.5, 'rgba(59, 130, 246, 0.08)')
    gradient.addColorStop(1, 'rgba(59, 130, 246, 0.02)')
    ctx.fillStyle = gradient
    ctx.beginPath()
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2)
    ctx.fill()

    // Outer circle
    ctx.strokeStyle = 'rgba(59, 130, 246, 0.25)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2)
    ctx.stroke()

    // Latitude lines
    for (let i = -90; i <= 90; i += 30) {
      ctx.beginPath()
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.1)'
      ctx.lineWidth = 0.5
      for (let j = 0; j <= 360; j += 5) {
        const point = projectPoint(i, j, rotationRef.current)
        if (j === 0) ctx.moveTo(point.x, point.y)
        else ctx.lineTo(point.x, point.y)
      }
      ctx.stroke()
    }

    // Longitude lines
    for (let i = 0; i <= 360; i += 30) {
      ctx.beginPath()
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.1)'
      ctx.lineWidth = 0.5
      for (let j = -90; j <= 90; j += 5) {
        const point = projectPoint(j, i, rotationRef.current)
        if (j === -90) ctx.moveTo(point.x, point.y)
        else ctx.lineTo(point.x, point.y)
      }
      ctx.stroke()
    }

    // Impact points
    points.forEach((point) => {
      const projected = projectPoint(point.lat, point.lng, rotationRef.current)
      if (projected.visible) {
        const glowGradient = ctx.createRadialGradient(
          projected.x, projected.y, 0,
          projected.x, projected.y, 15
        )
        glowGradient.addColorStop(0, `rgba(34, 197, 94, ${point.intensity})`)
        glowGradient.addColorStop(0.5, `rgba(34, 197, 94, ${point.intensity * 0.5})`)
        glowGradient.addColorStop(1, 'rgba(34, 197, 94, 0)')
        ctx.fillStyle = glowGradient
        ctx.beginPath()
        ctx.arc(projected.x, projected.y, 15, 0, Math.PI * 2)
        ctx.fill()

        ctx.fillStyle = `rgba(34, 197, 94, ${point.intensity})`
        ctx.beginPath()
        ctx.arc(projected.x, projected.y, 4, 0, Math.PI * 2)
        ctx.fill()

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)'
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.arc(projected.x, projected.y, 4, 0, Math.PI * 2)
        ctx.stroke()
      }
    })

    rotationRef.current += 0.2
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const startAnimation = (w: number, h: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = w * dpr
      canvas.height = h * dpr

      const ctx = canvas.getContext('2d')
      if (!ctx) return

      ctx.scale(dpr, dpr)

      const animate = () => {
        drawGlobe(ctx, w, h)
        animationFrameRef.current = requestAnimationFrame(animate)
      }

      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }
      animate()
    }

    // Use ResizeObserver to get real dimensions once the canvas is actually laid out
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (!entry) return
      const { width, height } = entry.contentRect
      if (width > 0 && height > 0) {
        setIsReady(true)
        startAnimation(width, height)
      }
    })

    observer.observe(canvas)

    return () => {
      observer.disconnect()
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }
    }
  }, [drawGlobe])

  return (
    <motion.div
      className={cn('relative w-full h-full', className)}
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: isReady ? 1 : 0, scale: isReady ? 1 : 0.95 }}
      transition={{ duration: 0.8, ease: [0.4, 0, 0.2, 1] }}
    >
      <canvas
        ref={canvasRef}
        className="w-full h-full"
        style={{ display: 'block', width: '100%', height: '100%' }}
      />
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-b from-background/80 to-transparent" />
        <div className="absolute bottom-0 left-0 w-full h-32 bg-gradient-to-t from-background/80 to-transparent" />
      </div>
    </motion.div>
  )
}
