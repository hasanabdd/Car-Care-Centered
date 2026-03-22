"use client"

import React, {
  forwardRef,
  useCallback,
  useMemo,
  useRef,
  useState,
  type JSX,
} from "react"
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  type PanInfo,
} from "framer-motion"
import { Check, Loader2, ArrowRight, X } from "lucide-react"
import { cn } from "@/lib/utils"

const DRAG_CONSTRAINTS = { left: 0, right: 155 }
const DRAG_THRESHOLD = 0.9

const BUTTON_STATES = {
  initial: { width: "13rem" },
  completed: { width: "8rem" },
}

const ANIMATION_CONFIG = {
  spring: {
    type: "spring" as const,
    stiffness: 400,
    damping: 40,
    mass: 0.8,
  },
}

type StatusIconProps = { status: string }

const StatusIcon: React.FC<StatusIconProps> = ({ status }) => {
  const iconMap: Record<string, JSX.Element> = useMemo(
    () => ({
      loading: <Loader2 className="animate-spin" size={20} />,
      success: <Check size={20} />,
      error: <X size={20} />,
    }),
    []
  )
  if (!iconMap[status]) return null
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.5 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0 }}
    >
      {iconMap[status]}
    </motion.div>
  )
}

interface SlideButtonProps {
  onComplete?: () => void
  label?: string
  className?: string
}

export const SlideButton = forwardRef<HTMLDivElement, SlideButtonProps>(
  ({ onComplete, label = "Slide to enter", className }, ref) => {
    const [isDragging, setIsDragging] = useState(false)
    const [completed, setCompleted] = useState(false)
    const [status, setStatus] = useState<"idle" | "loading" | "success">("idle")
    const dragHandleRef = useRef<HTMLDivElement | null>(null)

    const dragX = useMotionValue(0)
    const springX = useSpring(dragX, ANIMATION_CONFIG.spring)
    const dragProgress = useTransform(springX, [0, DRAG_CONSTRAINTS.right], [0, 1])

    // fade the label out as user drags
    const labelOpacity = useTransform(springX, [0, DRAG_CONSTRAINTS.right * 0.5], [1, 0])

    const handleDragStart = useCallback(() => {
      if (completed) return
      setIsDragging(true)
    }, [completed])

    const handleDragEnd = () => {
      if (completed) return
      setIsDragging(false)
      const progress = dragProgress.get()
      if (progress >= DRAG_THRESHOLD) {
        setCompleted(true)
        setStatus("loading")
        setTimeout(() => {
          setStatus("success")
          setTimeout(() => onComplete?.(), 400)
        }, 600)
      } else {
        dragX.set(0)
      }
    }

    const handleDrag = (
      _event: MouseEvent | TouchEvent | PointerEvent,
      info: PanInfo
    ) => {
      if (completed) return
      const newX = Math.max(0, Math.min(info.offset.x, DRAG_CONSTRAINTS.right))
      dragX.set(newX)
    }

    const thumbWidth = useTransform(springX, (x) => x + 52)

    return (
      <motion.div
        ref={ref}
        animate={completed ? BUTTON_STATES.completed : BUTTON_STATES.initial}
        transition={ANIMATION_CONFIG.spring}
        className={cn(
          "relative flex h-14 items-center justify-center rounded-full bg-white/10 border border-white/20 backdrop-blur-sm overflow-hidden",
          className
        )}
      >
        {/* sliding fill */}
        {!completed && (
          <motion.div
            style={{ width: thumbWidth }}
            className="absolute inset-y-0 left-0 z-0 rounded-full bg-accent/80"
          />
        )}

        {/* label */}
        {!completed && (
          <motion.span
            style={{ opacity: labelOpacity }}
            className="absolute inset-0 flex items-center justify-center text-sm font-semibold text-white/70 pointer-events-none select-none pl-14"
          >
            {label}
          </motion.span>
        )}

        <AnimatePresence>
          {!completed && (
            <motion.div
              ref={dragHandleRef}
              drag="x"
              dragConstraints={DRAG_CONSTRAINTS}
              dragElastic={0.05}
              dragMomentum={false}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
              onDrag={handleDrag}
              style={{ x: springX }}
              className="absolute left-1 z-10 flex cursor-grab items-center justify-center active:cursor-grabbing"
            >
              <div
                className={cn(
                  "w-12 h-12 rounded-full bg-white flex items-center justify-center shadow-lg transition-transform",
                  isDragging && "scale-110"
                )}
              >
                <ArrowRight className="w-5 h-5 text-accent" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {completed && (
            <motion.div
              className="absolute inset-0 flex items-center justify-center bg-accent rounded-full"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <AnimatePresence mode="wait">
                <StatusIcon status={status} />
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    )
  }
)

SlideButton.displayName = "SlideButton"
