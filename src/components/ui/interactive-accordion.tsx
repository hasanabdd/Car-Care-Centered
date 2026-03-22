"use client"

import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"

interface AccordionItem {
  id: string
  number: string
  title: string
  content: string
}

const WHO_WE_ARE_ITEMS: AccordionItem[] = [
  {
    id: "vision",
    number: "01",
    title: "Our Vision",
    content:
      "We're building Amman's premier car care marketplace — a single platform where every car owner can discover, compare, and book trusted service centers without a single phone call.",
  },
  {
    id: "partners",
    number: "02",
    title: "Vetted Partners",
    content:
      "Every center on our platform is hand-picked and quality-checked before joining. We verify their facilities, staff credentials, and customer reviews so you never have to guess.",
  },
  {
    id: "booking",
    number: "03",
    title: "Instant Booking",
    content:
      "No hold music, no back-and-forth texts. Browse real-time availability, pick a service, and confirm your appointment in under a minute — from anywhere, at any time.",
  },
  {
    id: "quality",
    number: "04",
    title: "Guaranteed Quality",
    content:
      "Your satisfaction is non-negotiable. If a service doesn't meet the standard we promised, we step in and make it right. Premium care, every single visit.",
  },
]

interface InteractiveAccordionProps {
  items?: AccordionItem[]
}

export function InteractiveAccordion({ items = WHO_WE_ARE_ITEMS }: InteractiveAccordionProps) {
  const [activeId, setActiveId] = useState<string | null>(null)
  const [hoveredId, setHoveredId] = useState<string | null>(null)

  return (
    <div className="w-full">
      {items.map((item, index) => {
        const isActive = activeId === item.id
        const isHovered = hoveredId === item.id

        return (
          <div 
            key={item.id}
            className="transition-all duration-300 relative border-b border-[rgba(28,26,23,0.06)]"
            style={{
              backgroundColor: isActive ? 'rgba(201, 169, 110, 0.04)' : 'transparent',
              borderLeft: isActive ? '3px solid #c9a96e' : '3px solid transparent',
              paddingLeft: isActive ? '20px' : '0px',
            }}
          >
            <motion.button
              onClick={() => setActiveId(isActive ? null : item.id)}
              onMouseEnter={() => setHoveredId(item.id)}
              onMouseLeave={() => setHoveredId(null)}
              className="w-full text-left relative outline-none"
              initial={false}
            >
              <div className="flex items-center gap-6 py-8 px-4">
                {/* Number with animated circle */}
                <div className="relative flex items-center justify-center w-9 h-9 flex-shrink-0">
                  <motion.div
                    className="absolute inset-0 rounded-full"
                    style={{ background: '#c9a96e' }}
                    initial={false}
                    animate={{
                      scale: isActive ? 1 : isHovered ? 0.85 : 0,
                      opacity: isActive ? 0.1 : isHovered ? 0.05 : 0,
                    }}
                    transition={{ type: "spring", stiffness: 400, damping: 25 }}
                  />
                  <motion.span
                    className="relative z-10 text-sm font-bold"
                    style={{ fontFamily: 'Syne, sans-serif', letterSpacing: '0.05em' }}
                    animate={{
                      color: isActive ? '#c9a96e' : '#c9a96e',
                    }}
                    transition={{ duration: 0.2 }}
                  >
                    {item.number}
                  </motion.span>
                </div>

                {/* Title */}
                <motion.h3
                  style={{
                    fontFamily: 'Cormorant Garamond, Georgia, serif',
                    fontWeight: 600,
                    fontSize: 'clamp(1.5rem, 4vw, 1.85rem)',
                    lineHeight: 1.1,
                  }}
                  animate={{
                    x: isActive || isHovered ? 4 : 0,
                    color: isActive ? '#1C1A17' : isHovered ? '#1C1A17' : '#1C1A17',
                  }}
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                >
                  {item.title}
                </motion.h3>

                {/* Plus / close indicator */}
                <div className="ml-auto flex-shrink-0">
                  <motion.div
                    className="w-10 h-10 flex items-center justify-center rounded-full"
                    style={{ background: isActive ? '#1C1A17' : 'rgba(28,26,23,0.03)' }}
                    animate={{ rotate: isActive ? 45 : 0 }}
                    transition={{ type: "spring", stiffness: 300, damping: 20 }}
                  >
                    <motion.svg
                      width="18" height="18" viewBox="0 0 16 16" fill="none"
                      animate={{ opacity: isActive || isHovered ? 1 : 0.6 }}
                      transition={{ duration: 0.2 }}
                    >
                      <path d="M1 8H15" stroke={isActive ? '#FFFFFF' : '#1C1A17'} strokeWidth="1.5" strokeLinecap="round" />
                      <path d="M8 1V15" stroke={isActive ? '#FFFFFF' : '#1C1A17'} strokeWidth="1.5" strokeLinecap="round" />
                    </motion.svg>
                  </motion.div>
                </div>
              </div>

              {/* Static border line (removed internally so wrapper border commands structure) */}
              
              {/* Animated foreground line removed (Clean active state background replaces it) */}
            </motion.button>

            {/* Expanded content */}
            <AnimatePresence mode="wait">
              {isActive && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{
                    height: "auto",
                    opacity: 1,
                    transition: {
                      height: { type: "spring", stiffness: 300, damping: 30 },
                      opacity: { duration: 0.2, delay: 0.08 },
                    },
                  }}
                  exit={{
                    height: 0,
                    opacity: 0,
                    transition: {
                      height: { type: "spring", stiffness: 300, damping: 30 },
                      opacity: { duration: 0.1 },
                    },
                  }}
                  className="overflow-hidden"
                >
                  <motion.p
                    className="px-4 pb-8 leading-[1.8]"
                    style={{
                      color: '#7A7168',
                      fontSize: '0.95rem',
                      fontWeight: 300,
                    }}
                    initial={{ y: -10, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: -10, opacity: 0 }}
                    transition={{ type: "tween", duration: 0.2, ease: "easeOut" }}
                  >
                    {item.content}
                  </motion.p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )
      })}
    </div>
  )
}
