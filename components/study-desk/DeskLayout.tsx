'use client';

import React, { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { SessionState } from '@/lib/sessionStorage';
import { DeskClock } from './DeskClock';
import { BookTask } from './BookTask';
import { SessionControls } from './SessionControls';
import { useTimer } from '@/hooks/useTimer';
import { getRemainingTime, getSessionProgress, formatTimeDisplay } from '@/lib/sessionEngine';

interface DeskLayoutProps {
  session: SessionState;
  isOwner: boolean;
  onAddTask: (title: string, duration: number) => void;
  onRemoveTask: (id: string) => void;
  onUpdateTask: (id: string, title: string, duration: number) => void;
  onStart: () => void;
  onPause: () => void;
  onNext: () => void;
  onStartBreak: (duration: number) => void;
  onExtendTime: () => void;
  onOpenTaskEditor: () => void;
  onTimerEnd: () => void;
}

export function DeskLayout({
  session,
  isOwner,
  onAddTask,
  onRemoveTask,
  onOpenTaskEditor,
  onStart,
  onPause,
  onNext,
  onStartBreak,
  onExtendTime,
  onTimerEnd,
}: DeskLayoutProps) {
  const currentTask = session.tasks[session.currentTaskIndex] || null;
  const isRunning = session.timerState === 'running';

  // Use the new session engine for time calculation
  const { remaining: timerRemaining } = useTimer(
    session.timerState,
    session.sessionStartTime,
    session.totalDuration,
    onTimerEnd,
    session.remainingAtPause
  );

  // Calculate progress for session
  const sessionProgress = useMemo(
    () => getSessionProgress(session.currentTaskIndex, session.tasks.length, {
      phase: session.timerState,
      sessionStartTime: session.sessionStartTime,
      phaseDuration: session.totalDuration,
      totalSessionDuration: session.totalDuration,
      lastSync: Date.now(),
    }),
    [session.currentTaskIndex, session.tasks.length, session.timerState, session.sessionStartTime, session.totalDuration]
  );

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <motion.div
          className="mb-12"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <h1 className="font-serif text-5xl font-bold text-primary mb-1">
            StudyTable
          </h1>
          <p className="text-muted-foreground text-sm tracking-mono">
            Session ID: <code className="font-mono text-xs text-primary">{session.id}</code>
          </p>
        </motion.div>

        {/* Main layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left sidebar - Tasks (responsive: mobile stacks under) */}
          <motion.div
            className="lg:col-span-3 space-y-4"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3, delay: 0.1 }}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-semibold text-primary">
                Tasks
              </h2>
              {isOwner && (
                <motion.button
                  onClick={onOpenTaskEditor}
                  whileTap={{ scale: 0.95 }}
                  className="px-3 py-1.5 bg-secondary text-secondary-foreground rounded text-sm font-medium hover:bg-primary hover:text-primary-foreground transition-colors"
                >
                  + Add
                </motion.button>
              )}
            </div>

            <div className="space-y-2 max-h-[500px] overflow-y-auto pr-2">
              <AnimatePresence mode="popLayout">
                {session.tasks.length === 0 ? (
                  <motion.div
                    className="desk-subtle text-center py-12"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                  >
                    <p className="text-sm text-muted-foreground">
                      {isOwner ? 'Add tasks to get started' : 'No tasks yet'}
                    </p>
                  </motion.div>
                ) : (
                  session.tasks.map((task, idx) => (
                    <BookTask
                      key={task.id}
                      task={task}
                      isActive={idx === session.currentTaskIndex && isRunning}
                      isCompleted={idx < session.currentTaskIndex}
                      canEdit={isOwner}
                      onDelete={isOwner ? () => onRemoveTask(task.id) : undefined}
                    />
                  ))
                )}
              </AnimatePresence>
            </div>
          </motion.div>

          {/* Center - Clock and controls */}
          <motion.div
            className="lg:col-span-6 space-y-8"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.15 }}
          >
            {/* Clock */}
            <div className="flex justify-center">
              <DeskClock remaining={timerRemaining} isRunning={isRunning} />
            </div>

            {/* Controls */}
            <SessionControls
              isOwner={isOwner}
              timerState={session.timerState}
              isRunning={isRunning}
              onStart={onStart}
              onPause={onPause}
              onNext={onNext}
              onBreak={() => onStartBreak(5)}
              onExtend={onExtendTime}
              currentTask={currentTask}
              tasksCount={session.tasks.length}
            />

            {/* Break indicator */}
            <AnimatePresence>
              {session.timerState === 'break' && (
                <motion.div
                  className="desk-subtle text-center py-3"
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                >
                  <p className="text-sm font-medium text-secondary">Take a break</p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Current task info */}
            <AnimatePresence mode="wait">
              {currentTask && session.timerState !== 'idle' && (
                <motion.div
                  key={currentTask.id}
                  className="bg-card rounded-lg p-4 border border-border"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                >
                  <h3 className="font-serif text-sm font-semibold text-primary mb-2 uppercase tracking-wide opacity-75">
                    Current Task
                  </h3>
                  <p className="text-foreground font-medium">{currentTask.title}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          {/* Right sidebar - Participants */}
          <motion.div
            className="lg:col-span-3 space-y-4"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3, delay: 0.1 }}
          >
            <h2 className="font-serif text-xl font-semibold text-primary">
              Focus Session
            </h2>
            
            {/* Participants */}
            <div className="desk-subtle space-y-3">
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                  Participants
                </p>
                <div className="space-y-2">
                  <AnimatePresence>
                    {Object.values(session.participants).map((participant) => (
                      <motion.div
                        key={participant.userId}
                        className="flex items-center gap-2.5"
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -10 }}
                      >
                        <motion.div
                          className="w-2 h-2 bg-secondary rounded-full"
                          animate={{ opacity: [1, 0.5, 1] }}
                          transition={{ duration: 2, repeat: Infinity }}
                        />
                        <span className="text-sm text-foreground font-medium">
                          {participant.userId.substring(0, 8)}
                        </span>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              </div>
            </div>

            {/* Progress indicator */}
            <div className="desk-subtle space-y-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                Session Progress
              </p>
              <div className="space-y-1">
                <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-gradient-to-r from-secondary to-primary rounded-full"
                    initial={{ width: '0%' }}
                    animate={{ width: `${Math.min(100, sessionProgress)}%` }}
                    transition={{ duration: 0.3, ease: 'easeOut' }}
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  Step {session.currentTaskIndex + 1} of {session.tasks.length}
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
