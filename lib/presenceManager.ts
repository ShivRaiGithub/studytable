'use client';

import { SessionStorage, SessionState } from './sessionStorage';

/**
 * Presence Manager
 * Handles heartbeat updates, participant tracking, and cleanup.
 */

export class PresenceManager {
  private heartbeatIntervals: Map<string, NodeJS.Timeout> = new Map();
  private cleanupIntervals: Map<string, NodeJS.Timeout> = new Map();

  /**
   * Start heartbeat for a user in a session.
   * Updates every 10 seconds to keep participant visible.
   */
  startHeartbeat(sessionId: string, userId: string, interval = 10000): void {
    // Clear existing interval
    this.stopHeartbeat(sessionId, userId);

    const key = `${sessionId}:${userId}`;
    const intervalId = setInterval(() => {
      SessionStorage.updateHeartbeat(sessionId, userId);
    }, interval);

    this.heartbeatIntervals.set(key, intervalId);
  }

  /**
   * Stop heartbeat for a user.
   */
  stopHeartbeat(sessionId: string, userId: string): void {
    const key = `${sessionId}:${userId}`;
    const intervalId = this.heartbeatIntervals.get(key);
    if (intervalId) {
      clearInterval(intervalId);
      this.heartbeatIntervals.delete(key);
    }
  }

  /**
   * Start periodic cleanup of inactive participants.
   */
  startCleanup(sessionId: string, interval = 30000, timeout = 30000): void {
    this.stopCleanup(sessionId);

    const intervalId = setInterval(() => {
      SessionStorage.cleanupInactiveParticipants(sessionId, timeout);
    }, interval);

    this.cleanupIntervals.set(sessionId, intervalId);
  }

  /**
   * Stop cleanup for a session.
   */
  stopCleanup(sessionId: string): void {
    const intervalId = this.cleanupIntervals.get(sessionId);
    if (intervalId) {
      clearInterval(intervalId);
      this.cleanupIntervals.delete(sessionId);
    }
  }

  /**
   * Get active participants count.
   */
  getActiveParticipants(sessionId: string): number {
    const session = SessionStorage.loadSession(sessionId);
    if (!session) return 0;
    return Object.keys(session.participants).length;
  }

  /**
   * Cleanup all intervals (on page unload).
   */
  cleanup(): void {
    for (const intervalId of this.heartbeatIntervals.values()) {
      clearInterval(intervalId);
    }
    for (const intervalId of this.cleanupIntervals.values()) {
      clearInterval(intervalId);
    }
    this.heartbeatIntervals.clear();
    this.cleanupIntervals.clear();
  }
}

// Singleton instance
export const presenceManager = new PresenceManager();
