const zone = "Asia/Jakarta";
const longDate = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: zone,
});
const shortDate = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  timeZone: zone,
});

/** "24 Desember 2026, 19.42" */
export const formatDateTime = (iso: string) =>
  longDate.format(new Date(iso)).replace(" pukul ", ", ");
/** "24 Des" */
export const formatDay = (iso: string) => shortDate.format(new Date(iso));

/** 48.86 or 1:08.90 */
export function formatTime(ms: number): string {
  const hundredths = Math.floor(ms / 10);
  const minutes = Math.floor(hundredths / 6000);
  const seconds = ((hundredths % 6000) / 100).toFixed(2);
  return minutes ? `${minutes}:${seconds.padStart(5, "0")}` : seconds;
}

/** Difference from the attempt before: "3.29 lebih cepat" */
export const formatChange = (ms: number) =>
  ms === 0
    ? "Sama"
    : `${formatTime(Math.abs(ms))} lebih ${ms < 0 ? "cepat" : "lambat"}`;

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

export const capitalize = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);
