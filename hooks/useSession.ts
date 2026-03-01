'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import {
  SessionState,
  UserState,
  Task,
  SessionStorage,
} from '@/lib/sessionStorage';
import { generateSessionId, getBroadcastChannelName } from '@/lib/sessionIdGenerator';
import { presenceManager } from '@/lib/presenceManager';

export interface UseSessionResult {
  session: SessionState | null;
  user: UserState | null;
  isOwner: boolean;
  isLoading: boolean;
  error: string | null;
  addTask: (title: string, duration: number) => void;
  removeTask: (taskId: string) => void;
  updateTask: (taskId: string, title: string, duration: number) => void;
  startTimer: () => void;
  pauseTimer: () => void;
  nextTask: () => void;
  startBreak: (duration: number) => void;
  extendTime: (minutes: number) => void;
  reset: () => void;
}

export function useSession(sessionId: string | null): UseSessionResult {
  const [session, setSession] = useState<SessionState | null>(null);
  const [user, setUser] = useState<UserState | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const broadcastChannelRef = useRef<BroadcastChannel | null>(null);
  const lastBroadcastRef = useRef<number>(0);
  const syncTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize session
  useEffect(() => {
    if (!sessionId) {
      setIsLoading(false);
      return;
    }

    // Check for expired session
    if (SessionStorage.isSessionExpired(sessionId)) {
      SessionStorage.deleteSession(sessionId);
      setError('Session expired');
      setIsLoading(false);
      return;
    }

    // Load or create session
    let currentSession = SessionStorage.loadSession(sessionId);
    if (!currentSession) {
      // Create new session
      const userId = Math.random().toString(36).substring(7);
      currentSession = {
        id: sessionId,
        tasks: [],
        currentTaskIndex: 0,
        timerState: 'idle',
        sessionStartTime: Date.now(),
        totalDuration: 25 * 60 * 1000, // 25 minutes default
        participants: {
          [userId]: { userId, lastSeen: Date.now() },
        },
        lastActiveTime: Date.now(),
        ownerId: userId,
        createdAt: Date.now(),
        version: 0,
      };
      SessionStorage.saveSession(sessionId, currentSession);

      // Save user as owner
      const userState: UserState = {
        userId,
        isOwner: true,
        joinedAt: Date.now(),
      };
      SessionStorage.saveUser(sessionId, userState);
      setUser(userState);
    } else {
      // Join existing session — all participants are collaborators
      let currentUser = SessionStorage.loadUser(sessionId);
      if (!currentUser) {
        const userId = Math.random().toString(36).substring(7);
        currentUser = {
          userId,
          isOwner: true,
          joinedAt: Date.now(),
        };
        SessionStorage.saveUser(sessionId, currentUser);
      } else if (!currentUser.isOwner) {
        // Upgrade existing non-owner users
        currentUser = { ...currentUser, isOwner: true };
        SessionStorage.saveUser(sessionId, currentUser);
      }
      setUser(currentUser);

      // Add to participants
      currentSession.participants[currentUser.userId] = {
        userId: currentUser.userId,
        lastSeen: Date.now(),
      };
    }

    setSession(currentSession);
    setIsLoading(false);

    // Setup BroadcastChannel for sync with debouncing
    try {
      const channel = new BroadcastChannel(getBroadcastChannelName(sessionId));
      broadcastChannelRef.current = channel;

      const handleMessage = (event: MessageEvent) => {
        // Debounce frequent updates
        const now = Date.now();
        if (now - lastBroadcastRef.current < 100) return;
        lastBroadcastRef.current = now;

        const updatedSession = SessionStorage.loadSession(sessionId);
        if (updatedSession) {
          setSession(updatedSession);
        }
      };

      channel.addEventListener('message', handleMessage);

      // Ensure presence is tracked
      presenceManager.startHeartbeat(sessionId, currentSession.participants[Object.keys(currentSession.participants)[0]].userId);
      presenceManager.startCleanup(sessionId);

      return () => {
        channel.removeEventListener('message', handleMessage);
        channel.close();
        presenceManager.stopHeartbeat(sessionId, Object.keys(currentSession.participants)[0]);
        presenceManager.stopCleanup(sessionId);
      };
    } catch (e) {
      // BroadcastChannel not supported, fallback to polling
      console.warn('[useSession] BroadcastChannel not available, using polling fallback');
    }
  }, [sessionId]);

  // Setup polling as fallback when BroadcastChannel unavailable
  useEffect(() => {
    if (!sessionId || broadcastChannelRef.current) return;

    const pollInterval = setInterval(() => {
      const updatedSession = SessionStorage.loadSession(sessionId);
      if (updatedSession) {
        setSession(updatedSession);
      }
    }, 1000);

    return () => clearInterval(pollInterval);
  }, [sessionId]);

  // Broadcast changes to all instances (debounced)
  const broadcast = useCallback(
    (updatedSession: SessionState) => {
      if (broadcastChannelRef.current) {
        // Debounce rapid broadcasts
        const now = Date.now();
        if (now - lastBroadcastRef.current < 50) return;
        lastBroadcastRef.current = now;

        broadcastChannelRef.current.postMessage({
          type: 'SESSION_UPDATE',
          session: updatedSession,
          timestamp: now,
        });
      }
    },
    []
  );

  const addTask = useCallback(
    (title: string, duration: number) => {
      if (!session || !user) return;

      const newTask: Task = {
        id: Math.random().toString(36).substring(7),
        title,
        duration,
      };

      const updated = {
        ...session,
        tasks: [...session.tasks, newTask],
        lastActiveTime: Date.now(),
      };

      SessionStorage.saveSession(sessionId!, updated);
      setSession(updated);
      broadcast(updated);
    },
    [session, user, sessionId, broadcast]
  );

  const removeTask = useCallback(
    (taskId: string) => {
      if (!session || !user) return;

      const updated = {
        ...session,
        tasks: session.tasks.filter((t) => t.id !== taskId),
        lastActiveTime: Date.now(),
      };

      SessionStorage.saveSession(sessionId!, updated);
      setSession(updated);
      broadcast(updated);
    },
    [session, user, sessionId, broadcast]
  );

  const updateTask = useCallback(
    (taskId: string, title: string, duration: number) => {
      if (!session || !user) return;

      const updated = {
        ...session,
        tasks: session.tasks.map((t) =>
          t.id === taskId ? { ...t, title, duration } : t
        ),
        lastActiveTime: Date.now(),
      };

      SessionStorage.saveSession(sessionId!, updated);
      setSession(updated);
      broadcast(updated);
    },
    [session, user, sessionId, broadcast]
  );

  const startTimer = useCallback(() => {
    if (!session || !user) return;

    // If resuming from pause, use the saved remaining time as the new duration
    const isResume = session.timerState === 'paused' && session.remainingAtPause !== undefined;
    const resumeDuration = isResume ? session.remainingAtPause! : (() => {
      const currentTask = session.tasks[session.currentTaskIndex];
      return currentTask ? currentTask.duration * 60 * 1000 : 25 * 60 * 1000;
    })();

    const updated = {
      ...session,
      timerState: 'running' as const,
      sessionStartTime: Date.now(),
      totalDuration: resumeDuration,
      remainingAtPause: undefined,
      lastActiveTime: Date.now(),
    };

    SessionStorage.saveSession(sessionId!, updated);
    setSession(updated);
    broadcast(updated);
  }, [session, user, sessionId, broadcast]);

  const pauseTimer = useCallback(() => {
    if (!session || !user) return;

    const elapsed = Date.now() - session.sessionStartTime;
    const remainingAtPause = Math.max(0, session.totalDuration - elapsed);

    const updated = {
      ...session,
      timerState: 'paused' as const,
      remainingAtPause,
      lastActiveTime: Date.now(),
    };

    SessionStorage.saveSession(sessionId!, updated);
    setSession(updated);
    broadcast(updated);
  }, [session, user, sessionId, broadcast]);

  const nextTask = useCallback(() => {
    if (!session || !user) return;

    const updated = {
      ...session,
      currentTaskIndex: Math.min(
        session.currentTaskIndex + 1,
        session.tasks.length - 1
      ),
      timerState: 'idle' as const,
      sessionStartTime: Date.now(),
      lastActiveTime: Date.now(),
    };

    SessionStorage.saveSession(sessionId!, updated);
    setSession(updated);
    broadcast(updated);
  }, [session, user, sessionId, broadcast]);

  const startBreak = useCallback(
    (duration: number) => {
      if (!session || !user) return;

      const updated = {
        ...session,
        timerState: 'break' as const,
        sessionStartTime: Date.now(),
        totalDuration: duration * 60 * 1000,
        lastActiveTime: Date.now(),
      };

      SessionStorage.saveSession(sessionId!, updated);
      setSession(updated);
      broadcast(updated);
    },
    [session, user, sessionId, broadcast]
  );

  const extendTime = useCallback(
    (minutes: number) => {
      if (!session || !user) return;

      const updated = {
        ...session,
        totalDuration: session.totalDuration + minutes * 60 * 1000,
        lastActiveTime: Date.now(),
      };

      SessionStorage.saveSession(sessionId!, updated);
      setSession(updated);
      broadcast(updated);
    },
    [session, user, sessionId, broadcast]
  );

  const reset = useCallback(() => {
    if (!session || !user) return;

    const updated = {
      ...session,
      currentTaskIndex: 0,
      timerState: 'idle' as const,
      sessionStartTime: Date.now(),
      totalDuration: 25 * 60 * 1000,
      lastActiveTime: Date.now(),
    };

    SessionStorage.saveSession(sessionId!, updated);
    setSession(updated);
    broadcast(updated);
  }, [session, user, sessionId, broadcast]);

  return {
    session,
    user,
    isOwner: true,
    isLoading,
    error,
    addTask,
    removeTask,
    updateTask,
    startTimer,
    pauseTimer,
    nextTask,
    startBreak,
    extendTime,
    reset,
  };
}
