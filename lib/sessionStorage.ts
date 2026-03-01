import { getSessionKey, getUserKey } from './sessionIdGenerator';

export interface Task {
  id: string;
  title: string;
  duration: number; // in minutes
}

export interface Participant {
  userId: string;
  lastSeen: number;
  username?: string;
}

export interface SessionState {
  id: string;
  tasks: Task[];
  currentTaskIndex: number;
  timerState: 'idle' | 'running' | 'paused' | 'break';
  sessionStartTime: number; // UNIX timestamp when timer started (shared across clients)
  totalDuration: number;
  remainingAtPause?: number; // ms remaining when the timer was paused
  participants: Record<string, Participant>;
  lastActiveTime: number;
  ownerId: string;
  createdAt: number;
  version: number; // For sync conflict resolution
}

export interface UserState {
  userId: string;
  isOwner: boolean;
  joinedAt: number;
}

export class SessionStorage {
  static saveSession(sessionId: string, state: SessionState): void {
    const key = getSessionKey(sessionId);
    // Increment version for sync tracking
    const updated = { ...state, version: (state.version || 0) + 1 };
    localStorage.setItem(key, JSON.stringify(updated));
  }

  static loadSession(sessionId: string): SessionState | null {
    const key = getSessionKey(sessionId);
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : null;
  }

  static deleteSession(sessionId: string): void {
    const key = getSessionKey(sessionId);
    localStorage.removeItem(key);
  }

  static saveUser(sessionId: string, user: UserState): void {
    const key = getUserKey(sessionId);
    localStorage.setItem(key, JSON.stringify(user));
  }

  static loadUser(sessionId: string): UserState | null {
    const key = getUserKey(sessionId);
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : null;
  }

  static deleteUser(sessionId: string): void {
    const key = getUserKey(sessionId);
    localStorage.removeItem(key);
  }

  static updateHeartbeat(sessionId: string, userId: string): void {
    const session = this.loadSession(sessionId);
    if (session && session.participants[userId]) {
      session.participants[userId].lastSeen = Date.now();
      session.lastActiveTime = Date.now();
      this.saveSession(sessionId, session);
    }
  }

  static cleanupInactiveParticipants(
    sessionId: string,
    timeoutMs: number = 30 * 1000
  ): void {
    const session = this.loadSession(sessionId);
    if (!session) return;

    const now = Date.now();
    const activeParticipants: Record<string, Participant> = {};

    for (const [userId, participant] of Object.entries(session.participants)) {
      if (now - participant.lastSeen < timeoutMs) {
        activeParticipants[userId] = participant;
      }
    }

    session.participants = activeParticipants;
    if (Object.keys(activeParticipants).length === 0) {
      session.lastActiveTime = Date.now();
    }
    this.saveSession(sessionId, session);
  }

  static isSessionExpired(sessionId: string, maxInactiveMs = 15 * 60 * 1000): boolean {
    const session = this.loadSession(sessionId);
    if (!session) return false;
    return Date.now() - session.lastActiveTime > maxInactiveMs;
  }

  static getAllSessions(): SessionState[] {
    const sessions: SessionState[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith('session_')) {
        const data = localStorage.getItem(key);
        if (data) {
          sessions.push(JSON.parse(data));
        }
      }
    }
    return sessions;
  }

  static expireAllSessions(maxInactiveMs = 15 * 60 * 1000): void {
    const sessions = this.getAllSessions();
    for (const session of sessions) {
      if (this.isSessionExpired(session.id, maxInactiveMs)) {
        this.deleteSession(session.id);
      }
    }
  }
}

