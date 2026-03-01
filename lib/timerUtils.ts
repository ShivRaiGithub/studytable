// Timer calculation helpers
export function calculateElapsed(startTime: number): number {
  return Math.max(0, Date.now() - startTime);
}

export function calculateRemaining(
  startTime: number,
  totalDuration: number
): number {
  const elapsed = calculateElapsed(startTime);
  return Math.max(0, totalDuration - elapsed);
}

// Format milliseconds to MM:SS
export function formatTime(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

// Convert minutes to milliseconds
export function minutesToMs(minutes: number): number {
  return minutes * 60 * 1000;
}

// Check if timer should ring (went from remaining > 0 to remaining <= 0)
export function shouldRing(prevRemaining: number, currentRemaining: number): boolean {
  return prevRemaining > 0 && currentRemaining <= 0;
}
