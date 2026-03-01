'use client';

import React, { useState, useCallback, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { DeskClock } from '@/components/study-desk/DeskClock';
import { BookTask } from '@/components/study-desk/BookTask';
import { TaskEditor } from '@/components/study-desk/TaskEditor';
import { SessionControls } from '@/components/study-desk/SessionControls';
import { useTimer } from '@/hooks/useTimer';
import type { Task } from '@/lib/types';

// ── Session log ────────────────────────────────────────────────
type LogEntry =
  | { type: 'task_start';    time: number; taskName: string; plannedMinutes: number }
  | { type: 'task_pause';    time: number }
  | { type: 'task_resume';   time: number }
  | { type: 'task_complete'; time: number }
  | { type: 'task_skip';     time: number; taskName: string }
  | { type: 'break_start';   time: number; plannedMinutes: number }
  | { type: 'break_end';     time: number };

function fmtTime(ts: number) {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}
function fmtDuration(ms: number) {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const h = Math.floor(m / 60);
  if (h > 0) return `${h}h ${m % 60}m ${s % 60}s`;
  if (m > 0) return `${m}m ${s % 60}s`;
  return `${s}s`;
}

function buildReport(log: LogEntry[], tasks: Task[]): string {
  const now = new Date();
  const lines: string[] = [];

  lines.push('StudyTable — Session Report');
  lines.push(`Generated: ${now.toLocaleDateString()} ${now.toLocaleTimeString()}`);
  lines.push('═'.repeat(46));
  lines.push('');

  if (log.length === 0) {
    lines.push('No activity recorded.');
    return lines.join('\n');
  }

  const sessionStart = log[0].time;
  const sessionEnd   = log[log.length - 1].time;
  const totalPlanned = tasks.reduce((s, t) => s + t.duration, 0);

  lines.push('SESSION SUMMARY');
  lines.push('─'.repeat(30));
  lines.push(`Started:        ${fmtTime(sessionStart)}`);
  lines.push(`Ended:          ${fmtTime(sessionEnd)}`);
  lines.push(`Session length: ${fmtDuration(sessionEnd - sessionStart)}`);
  lines.push(`Tasks planned:  ${tasks.length}  (${totalPlanned} min total)`);
  lines.push('');

  // ── Per-task breakdown ────────────────────────────────────────
  lines.push('TASK BREAKDOWN');
  lines.push('─'.repeat(30));

  let taskNum = 0;
  let i = 0;
  while (i < log.length) {
    const entry = log[i];
    if (entry.type === 'task_start') {
      taskNum++;
      const startTime = entry.time;
      const name = entry.taskName;
      const planned = entry.plannedMinutes;
      let pauses = 0;
      let pausedMs = 0;
      let lastPauseTime = 0;
      let endTime = sessionEnd;
      let status = 'in progress';

      // Scan forward until next task_start or end
      let j = i + 1;
      while (j < log.length) {
        const e = log[j];
        if (e.type === 'task_pause')    { pauses++; lastPauseTime = e.time; }
        if (e.type === 'task_resume')   { pausedMs += e.time - lastPauseTime; }
        if (e.type === 'task_complete') { endTime = e.time; status = 'Completed ✓'; break; }
        if (e.type === 'task_skip')     { endTime = e.time; status = 'Skipped'; break; }
        if (e.type === 'task_start')    { endTime = e.time; status = 'Interrupted'; break; }
        j++;
      }
      i = j + 1;

      const activeMs = (endTime - startTime) - pausedMs;
      lines.push(`${taskNum}. ${name}`);
      lines.push(`   Planned:    ${planned} min`);
      lines.push(`   Started:    ${fmtTime(startTime)}`);
      lines.push(`   Ended:      ${fmtTime(endTime)}`);
      lines.push(`   Active:     ${fmtDuration(activeMs)}${pauses > 0 ? ` (${pauses} pause${pauses > 1 ? 's' : ''}, ${fmtDuration(pausedMs)} paused)` : ''}`);
      lines.push(`   Status:     ${status}`);
      lines.push('');
    } else if (entry.type === 'break_start') {
      const bStart = entry.time;
      const planned = entry.plannedMinutes;
      let bEnd = sessionEnd;
      let k = i + 1;
      while (k < log.length) {
        if (log[k].type === 'break_end') { bEnd = log[k].time; k++; break; }
        k++;
      }
      i = k;
      lines.push(`   ☕ ${planned}-min break  (${fmtTime(bStart)} → ${fmtTime(bEnd)}, actual ${fmtDuration(bEnd - bStart)})`);
      lines.push('');
    } else {
      i++;
    }
  }

  lines.push('═'.repeat(46));
  return lines.join('\n');
}

function downloadTxt(content: string) {
  const blob = new Blob([content], { type: 'text/plain' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = `studytable-report-${new Date().toISOString().slice(0, 10)}.txt`;
  a.click();
  URL.revokeObjectURL(url);
}


export default function HomePage() {
  type TimerState = 'idle' | 'running' | 'paused' | 'break';

  const [tasks, setTasks] = useState<Task[]>([]);
  const [currentTaskIndex, setCurrentTaskIndex] = useState(0);
  const [timerState, setTimerState] = useState<TimerState>('idle');
  const [sessionStartTime, setSessionStartTime] = useState(Date.now());
  const [totalDuration, setTotalDuration] = useState(25 * 60 * 1000);
  const [remainingAtPause, setRemainingAtPause] = useState<number | undefined>(undefined);
  const [showTaskEditor, setShowTaskEditor] = useState(false);
  const [showBreakSelector, setShowBreakSelector] = useState(false);
  const [log, setLog] = useState<LogEntry[]>([]);

  // ── Audio ──────────────────────────────────────────────────────
  const audioRef = useRef<HTMLAudioElement | null>(null);
  useEffect(() => {
    const a = new Audio('/alarm.mp3');
    a.preload = 'auto';
    audioRef.current = a;
    return () => { audioRef.current = null; };
  }, []);

  const playAlarm = useCallback((loop = false) => {
    const a = audioRef.current;
    if (!a) return;
    a.loop = loop;
    a.currentTime = 0;
    a.play().catch(() => {});
  }, []);

  const stopAlarm = useCallback(() => {
    const a = audioRef.current;
    if (!a) return;
    a.loop = false;
    a.pause();
    a.currentTime = 0;
  }, []);

  // ── Timer ──────────────────────────────────────────────────────
  const timerStateRef = useRef<TimerState>('idle');
  useEffect(() => { timerStateRef.current = timerState; }, [timerState]);

  const handleTimerEnd = useCallback(() => {
    if (timerStateRef.current === 'break') {
      playAlarm(false); // single play for break-end
      setLog(prev => [...prev, { type: 'break_end', time: Date.now() }]);
      setTimerState('idle');
    } else {
      playAlarm(true); // loop until user acts
      setLog(prev => [...prev, { type: 'task_complete', time: Date.now() }]);
      setTimerState('idle');
      setShowBreakSelector(true);
    }
  }, [playAlarm]);

  const { remaining } = useTimer(
    timerState,
    sessionStartTime,
    totalDuration,
    handleTimerEnd,
    remainingAtPause
  );

  const currentTask = tasks[currentTaskIndex] ?? null;
  const isRunning = timerState === 'running';

  // ── Task management ────────────────────────────────────────────
  const addTask = useCallback((title: string, duration: number) => {
    setTasks(prev => [...prev, { id: Math.random().toString(36).substring(7), title, duration }]);
  }, []);

  const removeTask = useCallback((id: string) => {
    setTasks(prev => {
      const idx = prev.findIndex(t => t.id === id);
      const next = prev.filter(t => t.id !== id);
      setCurrentTaskIndex(cur => (idx < cur ? Math.max(0, cur - 1) : Math.min(cur, Math.max(0, next.length - 1))));
      return next;
    });
  }, []);

  // ── Timer controls (also unlock audio on first start) ─────────
  const startTimer = useCallback(() => {
    // Unlock audio on first user gesture
    if (audioRef.current) {
      audioRef.current.play().then(() => { audioRef.current!.pause(); audioRef.current!.currentTime = 0; }).catch(() => {});
    }
    const isResume = timerState === 'paused' && remainingAtPause !== undefined;
    const duration = isResume
      ? remainingAtPause!
      : (tasks[currentTaskIndex]?.duration ?? 25) * 60 * 1000;
    setTotalDuration(duration);
    setRemainingAtPause(undefined);
    setSessionStartTime(Date.now());
    setTimerState('running');
    if (!isResume && tasks[currentTaskIndex]) {
      setLog(prev => [...prev, { type: 'task_start', time: Date.now(), taskName: tasks[currentTaskIndex].title, plannedMinutes: tasks[currentTaskIndex].duration }]);
    } else if (isResume) {
      setLog(prev => [...prev, { type: 'task_resume', time: Date.now() }]);
    }
  }, [timerState, remainingAtPause, tasks, currentTaskIndex]);

  const pauseTimer = useCallback(() => {
    const elapsed = Date.now() - sessionStartTime;
    setRemainingAtPause(Math.max(0, totalDuration - elapsed));
    setTimerState('paused');
    setLog(prev => [...prev, { type: 'task_pause', time: Date.now() }]);
  }, [sessionStartTime, totalDuration]);

  const nextTask = useCallback(() => {
    const skippedTask = tasks[currentTaskIndex];
    if (skippedTask && timerState !== 'idle') {
      setLog(prev => [...prev, { type: 'task_skip', time: Date.now(), taskName: skippedTask.title }]);
    }
    setCurrentTaskIndex(prev => Math.min(prev + 1, tasks.length - 1));
    setTimerState('idle');
    setRemainingAtPause(undefined);
    setSessionStartTime(Date.now());
  }, [tasks, currentTaskIndex, timerState]);

  const startBreak = useCallback((duration: number) => {
    setLog(prev => [...prev, { type: 'break_start', time: Date.now(), plannedMinutes: duration }]);
    setTotalDuration(duration * 60 * 1000);
    setRemainingAtPause(undefined);
    setSessionStartTime(Date.now());
    setTimerState('break');
  }, []);

  const extendTime = useCallback(() => {
    setTotalDuration(prev => prev + 5 * 60 * 1000);
  }, []);

  const sessionProgress = tasks.length === 0 ? 0 :
    Math.min(100, (currentTaskIndex / tasks.length) * 100);

  const hasActivity = log.length > 0;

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
          <p className="text-muted-foreground text-sm">
            Focus, one task at a time.
          </p>
        </motion.div>

        {/* Main 3-column layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

          {/* Left — Tasks */}
          <motion.div
            className="lg:col-span-3 space-y-4"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3, delay: 0.1 }}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-semibold text-primary">Tasks</h2>
              <motion.button
                onClick={() => setShowTaskEditor(true)}
                whileTap={{ scale: 0.95 }}
                className="px-3 py-1.5 bg-secondary text-secondary-foreground rounded text-sm font-medium hover:bg-primary hover:text-primary-foreground transition-colors"
              >
                + Add
              </motion.button>
            </div>

            <div className="space-y-2 max-h-125 overflow-y-auto pr-2">
              <AnimatePresence mode="popLayout">
                {tasks.length === 0 ? (
                  <motion.div
                    className="desk-subtle text-center py-12"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                  >
                    <p className="text-sm text-muted-foreground">Add tasks to get started</p>
                  </motion.div>
                ) : (
                  tasks.map((task, idx) => (
                    <BookTask
                      key={task.id}
                      task={task}
                      isActive={idx === currentTaskIndex && isRunning}
                      isCompleted={idx < currentTaskIndex}
                      canEdit
                      onDelete={() => removeTask(task.id)}
                    />
                  ))
                )}
              </AnimatePresence>
            </div>
          </motion.div>

          {/* Center — Clock & controls */}
          <motion.div
            className="lg:col-span-6 space-y-8"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.15 }}
          >
            <div className="flex justify-center">
              <DeskClock remaining={remaining} isRunning={isRunning} />
            </div>

            <SessionControls
              timerState={timerState}
              isRunning={isRunning}
              tasksCount={tasks.length}
              onStart={startTimer}
              onPause={pauseTimer}
              onNext={nextTask}
              onBreak={startBreak}
              onExtend={extendTime}
            />

            <AnimatePresence>
              {timerState === 'break' && (
                <motion.div
                  className="desk-subtle text-center py-3"
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                >
                  <p className="text-sm font-medium text-secondary">☕ Break time</p>
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence mode="wait">
              {currentTask && timerState !== 'idle' && (
                <motion.div
                  key={currentTask.id}
                  className="bg-card rounded-lg p-4 border border-border"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                >
                  <h3 className="font-serif text-sm font-semibold text-primary mb-1 uppercase tracking-wide opacity-75">
                    Current Task
                  </h3>
                  <p className="text-foreground font-medium">{currentTask.title}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          {/* Right — Progress */}
          <motion.div
            className="lg:col-span-3 space-y-4"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3, delay: 0.1 }}
          >
            <h2 className="font-serif text-xl font-semibold text-primary">Progress</h2>

            <div className="desk-subtle space-y-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                Session
              </p>
              <div className="space-y-1">
                <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-linear-to-r from-secondary to-primary rounded-full"
                    initial={{ width: '0%' }}
                    animate={{ width: `${sessionProgress}%` }}
                    transition={{ duration: 0.3, ease: 'easeOut' }}
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  Task {tasks.length === 0 ? 0 : currentTaskIndex + 1} of {tasks.length}
                </p>
              </div>
            </div>

            {tasks.length > 0 && (
              <div className="desk-subtle space-y-2">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  Total time
                </p>
                <p className="text-sm text-foreground font-medium">
                  {tasks.reduce((sum, t) => sum + t.duration, 0)} min
                </p>
              </div>
            )}

            {hasActivity && (
              <motion.button
                onClick={() => downloadTxt(buildReport(log, tasks))}
                whileTap={{ scale: 0.97 }}
                className="w-full px-3 py-2.5 bg-secondary text-secondary-foreground rounded-lg text-sm font-semibold hover:bg-primary hover:text-primary-foreground transition-colors flex items-center justify-center gap-2"
              >
                <span>↓</span> Download Report
              </motion.button>
            )}
          </motion.div>
        </div>
      </div>

      {/* Task editor modal */}
      <TaskEditor
        isOpen={showTaskEditor}
        onClose={() => setShowTaskEditor(false)}
        onAdd={(title, duration) => {
          addTask(title, duration);
          setShowTaskEditor(false);
        }}
      />

      {/* Break / next selector after timer ends */}
      {showBreakSelector && (
        <motion.div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <motion.div
            className="bg-card rounded-lg shadow-lg max-w-sm w-full p-6 border border-border"
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.2 }}
          >
            <h2 className="font-serif text-2xl font-bold text-primary mb-2">Task Complete</h2>
            <p className="text-muted-foreground mb-6">Take a break or move to the next task?</p>
            <div className="flex gap-3">
              <motion.button
                onClick={() => { stopAlarm(); startBreak(5); setShowBreakSelector(false); }}
                whileTap={{ scale: 0.95 }}
                className="flex-1 bg-secondary text-secondary-foreground py-2 rounded-lg font-semibold hover:bg-accent transition-colors"
              >
                5 min Break
              </motion.button>
              <motion.button
                onClick={() => { stopAlarm(); nextTask(); setShowBreakSelector(false); }}
                whileTap={{ scale: 0.95 }}
                className="flex-1 bg-primary text-primary-foreground py-2 rounded-lg font-semibold hover:shadow-md transition-shadow"
              >
                Next Task
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </div>
  );
}
