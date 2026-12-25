/** 48.86 or 1:08.90 */
export function formatTime(ms: number): string {
  const hundredths = Math.floor(ms / 10);
  const minutes = Math.floor(hundredths / 6000);
  const seconds = ((hundredths % 6000) / 100).toFixed(2);
  return minutes ? `${minutes}:${seconds.padStart(5, "0")}` : seconds;
}

/**
 * Speedcubing average: drop the best and the worst, then average the rest.
 * Null until there are enough times.
 */
export function trimmedAverage(times: number[], count: number): number | null {
  if (times.length < count) return null;
  const middle = times
    .slice(-count)
    .sort((a, b) => a - b)
    .slice(1, -1);
  return middle.reduce((a, b) => a + b, 0) / middle.length;
}
