// Session ID generation and validation
export function generateSessionId(): string {
  return Math.random().toString().substring(2, 14).padEnd(12, '0');
}

export function isValidSessionId(id: unknown): boolean {
  return typeof id === 'string' && /^\d{12}$/.test(id);
}

// Session storage keys
export function getSessionKey(sessionId: string): string {
  return `studyTable_session_${sessionId}`;
}

export function getUserKey(sessionId: string): string {
  return `studyTable_user_${sessionId}`;
}

export function getBroadcastChannelName(sessionId: string): string {
  return `studyTable_${sessionId}`;
}
