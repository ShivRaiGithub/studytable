'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { getRemainingTime, hasPhaseCompleted, formatTimeDisplay } from '@/lib/sessionEngine';

export interface UseTimerResult {
  remaining: number;
  isRunning: boolean;
  onTimerEnd: () => void;
}

export function useTimer(
  timerState: 'idle' | 'running' | 'paused' | 'break',
  sessionStartTime: number,
  totalDuration: number,
  onTimerEnd?: () => void,
  remainingAtPause?: number
): UseTimerResult {
  const [remaining, setRemaining] = useState(totalDuration);
  const prevRemainingRef = useRef(totalDuration);

  useEffect(() => {
    if (timerState === 'idle') {
      setRemaining(totalDuration);
      prevRemainingRef.current = totalDuration;
      return;
    }

    if (timerState === 'paused') {
      const display = remainingAtPause !== undefined ? remainingAtPause : totalDuration;
      setRemaining(display);
      prevRemainingRef.current = display;
      return;
    }

    // 'running' and 'break' both count down
    const interval = setInterval(() => {
      const elapsed = Date.now() - sessionStartTime;
      const newRemaining = Math.max(0, totalDuration - elapsed);

      setRemaining(newRemaining);

      if (hasPhaseCompleted(prevRemainingRef.current, newRemaining)) {
        onTimerEnd?.();
      }

      prevRemainingRef.current = newRemaining;
    }, 100);

    return () => clearInterval(interval);
  }, [timerState, sessionStartTime, totalDuration, onTimerEnd, remainingAtPause]);

  return {
    remaining,
    isRunning: timerState === 'running',
    onTimerEnd: onTimerEnd || (() => {}),
  };
}
