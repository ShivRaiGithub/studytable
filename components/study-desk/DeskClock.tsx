'use client';

import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { formatTimeDisplay } from '@/lib/sessionEngine';

interface DeskClockProps {
  remaining: number;
  isRunning: boolean;
}

export function DeskClock({ remaining, isRunning }: DeskClockProps) {
  const displayTime = useMemo(() => formatTimeDisplay(remaining), [remaining]);
  const [minutes, seconds] = displayTime.split(':').map(Number);

  return (
    <motion.div
      className="flex flex-col items-center gap-3"
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
    >
      {/* Clock circle with markers */}
      <motion.div
        className="relative w-40 h-40 rounded-full bg-card border-4 border-primary shadow-lg flex items-center justify-center"
        animate={isRunning ? { boxShadow: ['0 0 20px rgba(139, 115, 85, 0.3)', '0 0 30px rgba(139, 115, 85, 0.5)', '0 0 20px rgba(139, 115, 85, 0.3)'] } : {}}
        transition={{ duration: 2, repeat: isRunning ? Infinity : 0, ease: 'easeInOut' }}
      >
        {/* SVG Clock face with hour markers */}
        <svg
          className="absolute w-full h-full"
          viewBox="0 0 100 100"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Hour markers */}
          {[...Array(12)].map((_, i) => {
            const angle = (i * 30) * (Math.PI / 180);
            const x1 = 50 + 35 * Math.sin(angle);
            const y1 = 50 - 35 * Math.cos(angle);
            const x2 = 50 + 40 * Math.sin(angle);
            const y2 = 50 - 40 * Math.cos(angle);
            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="currentColor"
                strokeWidth="1.5"
                className="text-primary opacity-60"
              />
            );
          })}
          {/* Center dot */}
          <circle cx="50" cy="50" r="2.5" fill="currentColor" className="text-primary" />
        </svg>

        {/* Time display with animation on running state */}
        <motion.div
          className="text-center z-10"
          animate={isRunning ? { scale: [1, 1.02, 1] } : {}}
          transition={{ duration: 0.5, repeat: isRunning ? Infinity : 0, ease: 'easeInOut' }}
        >
          <div className="font-mono text-3xl font-bold text-primary leading-tight">
            {displayTime}
          </div>
        </motion.div>
      </motion.div>

      {/* Status indicator */}
      {isRunning && (
        <motion.div
          className="flex items-center gap-2 text-sm text-secondary"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
        >
          <motion.div
            className="w-2 h-2 bg-secondary rounded-full"
            animate={{ opacity: [1, 0.3, 1] }}
            transition={{ duration: 1.5, repeat: Infinity }}
          />
          <span className="font-medium">Running</span>
        </motion.div>
      )}
    </motion.div>
  );
}
