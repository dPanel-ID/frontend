/**
 * Build time limits offered for an application, as Go durations. The API
 * accepts 1m to 3h and stores the value as the definition's build.timeout.
 */
export const BUILD_TIMEOUT_PRESETS = [
  '15m',
  '30m',
  '60m',
  '120m',
  '180m',
] as const;

/** "90m" as "1 h 30 min"; anything that is not hours and minutes as is. */
export function formatBuildTimeout(value: string) {
  const match = /^(?:(\d+)h)?(?:(\d+)m)?$/.exec(value);
  if (!match) return value;
  const total = Number(match[1] ?? 0) * 60 + Number(match[2] ?? 0);
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  if (hours && minutes) return `${hours} h ${minutes} min`;
  if (hours) return `${hours} h`;
  return `${minutes} min`;
}
