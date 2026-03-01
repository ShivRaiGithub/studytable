'use client';

/**
 * Session Engine
 * Handles timer phase calculation and timing logic with shared timestamps.
 * All clients derive time from shared session start/duration state.
 */

export type Phase = 'idle' | 'running' | 'paused' | 'break';

export interface TimingState {
  phase: Phase;
  sessionStartTime: number; // UNIX timestamp when phase started
  phaseDuration: number; // milliseconds for current phase
  totalSessionDuration: number; // cumulative duration at session level
  lastSync: number; // timestamp of last state update
}

/**
 * Calculate remaining time in current phase using shared timestamps.
 * Prevents drift by computing time from server timestamps, not local intervals.
 */
export function getRemainingTime(timing: TimingState): number {
  if (timing.phase !== 'running') {
    return timing.phaseDuration;
  }

  const elapsed = Date.now() - timing.sessionStartTime;
  const remaining = Math.max(0, timing.phaseDuration - elapsed);
  
  return remaining;
}

/**
 * Check if phase just completed (used for triggering alerts).
 */
export function hasPhaseCompleted(
  prevRemaining: number,
  currentRemaining: number
): boolean {
  return prevRemaining > 0 && currentRemaining <= 0;
}

/**
 * Transition to next phase while maintaining shared timestamps.
 */
export function createPhaseTransition(
  newPhase: Phase,
  duration: number
): TimingState {
  return {
    phase: newPhase,
    sessionStartTime: Date.now(),
    phaseDuration: duration,
    totalSessionDuration: duration,
    lastSync: Date.now(),
  };
}

/**
 * Extend current phase duration (e.g., +5 minutes).
 */
export function extendPhase(
  timing: TimingState,
  additionalMs: number
): TimingState {
  // Calculate time already elapsed in this phase
  const elapsed = Date.now() - timing.sessionStartTime;
  const wasRunning = timing.phase === 'running';
  
  return {
    ...timing,
    // If running, keep session start time so elapsed time is preserved
    sessionStartTime: wasRunning ? timing.sessionStartTime : Date.now(),
    phaseDuration: timing.phaseDuration + additionalMs,
    totalSessionDuration: timing.totalSessionDuration + additionalMs,
    lastSync: Date.now(),
    phase: wasRunning ? 'running' : timing.phase,
  };
}

/**
 * Resume a paused timer while maintaining elapsed time.
 */
export function resumePhase(timing: TimingState): TimingState {
  if (timing.phase !== 'paused') {
    return timing;
  }

  return {
    ...timing,
    phase: 'running',
    sessionStartTime: Date.now(), // Reset start for new run
    lastSync: Date.now(),
  };
}

/**
 * Calculate progress percentage for UI indicators.
 */
export function getPhaseProgress(timing: TimingState): number {
  if (timing.phaseDuration === 0) return 0;
  const remaining = getRemainingTime(timing);
  const elapsed = timing.phaseDuration - remaining;
  return Math.max(0, Math.min(100, (elapsed / timing.phaseDuration) * 100));
}

/**
 * Format time display (MM:SS).
 */
export function formatTimeDisplay(ms: number): string {
  const totalSeconds = Math.ceil(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

/**
 * Calculate how far through entire session we are.
 */
export function getSessionProgress(
  taskIndex: number,
  tasksCount: number,
  timing: TimingState
): number {
  if (tasksCount === 0) return 0;
  const taskProgress = (taskIndex / tasksCount) * 100;
  const phaseProgress = getPhaseProgress(timing);
  const currentTaskWeight = (1 / tasksCount) * 100;
  return taskProgress + (phaseProgress / 100) * currentTaskWeight;
}
