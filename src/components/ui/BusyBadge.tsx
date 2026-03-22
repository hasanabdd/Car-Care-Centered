import React from 'react';
import { motion } from 'framer-motion';

interface BusyBadgeProps {
  message?: string;
  size?: 'sm' | 'md';
}

/**
 * Non-blocking "busy right now" indicator shown on center cards and detail pages.
 * Customers can still book future slots even when the shop is busy.
 */
export function BusyBadge({ message, size = 'sm' }: BusyBadgeProps) {
  const text = message?.trim() || 'Busy right now';

  if (size === 'md') {
    return (
      <motion.div
        initial={{ opacity: 0, y: -6 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-2 px-4 py-2.5 rounded-2xl"
        style={{
          background: 'rgba(184,149,106,0.12)',
          border: '1px solid rgba(184,149,106,0.3)',
        }}
      >
        <span className="relative flex h-2.5 w-2.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-60"
            style={{ background: '#B8956A' }} />
          <span className="relative inline-flex rounded-full h-2.5 w-2.5"
            style={{ background: '#B8956A' }} />
        </span>
        <span className="text-xs font-semibold" style={{ color: '#8B7355' }}>
          {text}
        </span>
        <span className="text-[10px]" style={{ color: 'rgba(28,26,23,0.4)' }}>
          — You can still book for later
        </span>
      </motion.div>
    );
  }

  return (
    <div
      className="flex items-center gap-1 px-2 py-0.5 rounded-full"
      style={{
        background: 'rgba(184,149,106,0.15)',
        border: '1px solid rgba(184,149,106,0.3)',
      }}
    >
      <span className="w-1.5 h-1.5 rounded-full animate-pulse"
        style={{ background: '#B8956A' }} />
      <span className="text-[8px] font-bold uppercase tracking-wide"
        style={{ color: '#B8956A' }}>
        {text}
      </span>
    </div>
  );
}
