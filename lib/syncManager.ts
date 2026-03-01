import { SessionState, SessionStorage } from './sessionStorage';

/**
 * Manages cross-tab and cross-instance synchronization for sessions.
 * Handles BroadcastChannel with fallback to localStorage polling.
 */
export class SyncManager {
  private broadcastChannel: BroadcastChannel | null = null;
  private pollingInterval: NodeJS.Timeout | null = null;
  private lastSyncTime: number = 0;
  private syncDebounceMs: number = 100;
  private listeners: Set<(state: SessionState) => void> = new Set();
  private sessionId: string;

  constructor(sessionId: string) {
    this.sessionId = sessionId;
    this.initializeBroadcastChannel();
  }

  private initializeBroadcastChannel(): void {
    try {
      const channelName = `studio_session_${this.sessionId}`;
      this.broadcastChannel = new BroadcastChannel(channelName);

      this.broadcastChannel.addEventListener('message', (event) => {
        if (event.data.type === 'SESSION_UPDATE') {
          this.notifyListeners(event.data.session);
        }
      });
    } catch (e) {
      console.warn('[SyncManager] BroadcastChannel not available, using polling');
      this.fallbackToPolling();
    }
  }

  private fallbackToPolling(): void {
    this.pollingInterval = setInterval(() => {
      const session = SessionStorage.loadSession(this.sessionId);
      if (session) {
        this.notifyListeners(session);
      }
    }, 2000); // Poll every 2 seconds as fallback
  }

  /**
   * Subscribe to session changes
   */
  public subscribe(listener: (state: SessionState) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /**
   * Broadcast session update to all instances with debouncing
   */
  public broadcastUpdate(session: SessionState): void {
    const now = Date.now();
    if (now - this.lastSyncTime < this.syncDebounceMs) {
      return;
    }

    this.lastSyncTime = now;

    if (this.broadcastChannel) {
      try {
        this.broadcastChannel.postMessage({
          type: 'SESSION_UPDATE',
          session,
          timestamp: now,
        });
      } catch (e) {
        console.warn('[SyncManager] Failed to broadcast update', e);
      }
    }

    // Also update localStorage for persistence
    SessionStorage.saveSession(this.sessionId, session);
  }

  /**
   * Notify all subscribers of a state change
   */
  private notifyListeners(session: SessionState): void {
    this.listeners.forEach((listener) => {
      try {
        listener(session);
      } catch (e) {
        console.error('[SyncManager] Listener error', e);
      }
    });
  }

  /**
   * Cleanup resources
   */
  public destroy(): void {
    if (this.broadcastChannel) {
      this.broadcastChannel.close();
      this.broadcastChannel = null;
    }

    if (this.pollingInterval) {
      clearInterval(this.pollingInterval);
      this.pollingInterval = null;
    }

    this.listeners.clear();
  }
}
