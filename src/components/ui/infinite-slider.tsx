"use client";

import { motion, useAnimationControls } from "framer-motion";
import React, { useEffect, useRef, useState } from "react";
import { cn } from "../../lib/utils";

interface InfiniteSliderProps {
  children: React.ReactNode;
  gap?: number;
  duration?: number;
  reverse?: boolean;
  className?: string;
}

export function InfiniteSlider({
  children,
  gap = 16,
  duration = 40,
  reverse = false,
  className,
}: InfiniteSliderProps) {
  const [width, setWidth] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const controls = useAnimationControls();

  useEffect(() => {
    if (containerRef.current) {
      const contentWidth = containerRef.current.scrollWidth / 2;
      setWidth(contentWidth);
    }
  }, [children]);

  useEffect(() => {
    if (width > 0) {
      controls.start({
        x: reverse ? [0, -width] : [-width, 0],
        transition: {
          duration,
          ease: "linear",
          repeat: Infinity,
        },
      });
    }
  }, [width, duration, reverse, controls]);

  return (
    <div className={cn("overflow-hidden", className)}>
      <motion.div
        ref={containerRef}
        animate={controls}
        className="flex"
        style={{ gap: `${gap}px` }}
      >
        {children}
        {children}
      </motion.div>
    </div>
  );
}
