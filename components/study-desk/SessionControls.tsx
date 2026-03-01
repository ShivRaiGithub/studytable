'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Pause, SkipForward, Coffee, Plus } from 'lucide-react';

interface SessionControlsProps {
  timerState: 'idle' | 'running' | 'paused' | 'break';
  isRunning: boolean;
  onStart: () => void;
  onPause: () => void;
  onNext: () => void;
  onBreak: (duration: number) => void;
  onExtend: () => void;
  tasksCount: number;
}

export function SessionControls({
  timerState,
  isRunning,
  onStart,
  onPause,
  onNext,
  onBreak,
  onExtend,
  tasksCount,
}: SessionControlsProps) {
  const [showBreakOptions, setShowBreakOptions] = useState(false);

  if (tasksCount === 0) {
    return (
      <motion.div
        className="desk-subtle text-center"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <p className="text-sm text-muted-foreground">Add tasks to begin</p>
      </motion.div>
    );
  }

  return (
    <motion.div
      className="desk-subtle space-y-4"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      {/* Primary controls */}
      <div className="grid grid-cols-2 gap-3">
        <motion.button
          onClick={isRunning ? onPause : onStart}
          whileTap={{ scale: 0.98 }}
          whileHover={{ scale: 1.02 }}
          className={`flex items-center justify-center gap-2 py-3 rounded-lg font-semibold transition-all ${
            isRunning
              ? 'bg-destructive text-destructive-foreground hover:opacity-90'
              : 'bg-primary text-primary-foreground hover:shadow-lg'
          }`}
        >
          {isRunning ? (
            <>
              <Pause className="w-4 h-4" />
              <span>Pause</span>
            </>
          ) : (
            <>
              <Play className="w-4 h-4" />
              <span>Start</span>
            </>
          )}
        </motion.button>

        <motion.button
          onClick={onNext}
          disabled={tasksCount === 0}
          whileTap={{ scale: 0.98 }}
          whileHover={{ scale: 1.02 }}
          className="flex items-center justify-center gap-2 bg-secondary text-secondary-foreground py-3 rounded-lg font-semibold hover:bg-primary hover:text-primary-foreground transition-colors disabled:opacity-50"
        >
          <SkipForward className="w-4 h-4" />
          <span>Next</span>
        </motion.button>
      </div>

      {/* Secondary controls */}
      <div className="grid grid-cols-2 gap-3">
        <div className="relative">
          <motion.button
            onClick={() => setShowBreakOptions(!showBreakOptions)}
            whileTap={{ scale: 0.98 }}
            whileHover={{ scale: 1.02 }}
            className="w-full flex items-center justify-center gap-2 bg-accent text-accent-foreground py-3 rounded-lg font-semibold hover:shadow-lg transition-shadow"
          >
            <Coffee className="w-4 h-4" />
            <span>Break</span>
          </motion.button>

          <AnimatePresence>
            {showBreakOptions && (
              <motion.div
                className="absolute top-full mt-2 left-0 right-0 bg-card border border-border rounded-lg shadow-lg z-10 overflow-hidden"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.15 }}
              >
                {[5, 10, 15].map((minutes, idx) => (
                  <motion.button
                    key={minutes}
                    onClick={() => {
                      onBreak(minutes);
                      setShowBreakOptions(false);
                    }}
                    whileHover={{ backgroundColor: 'rgba(139, 115, 85, 0.1)' }}
                    className="w-full px-3 py-2 text-sm text-left text-foreground transition-colors"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.05 }}
                  >
                    {minutes} min break
                  </motion.button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <motion.button
          onClick={onExtend}
          whileTap={{ scale: 0.98 }}
          whileHover={{ scale: 1.02 }}
          className="flex items-center justify-center gap-2 bg-secondary text-secondary-foreground py-3 rounded-lg font-semibold hover:bg-primary hover:text-primary-foreground transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>+5 min</span>
        </motion.button>
      </div>


    </motion.div>
  );
}
