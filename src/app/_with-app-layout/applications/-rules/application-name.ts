/**
 * The names the API accepts for an application: words of letters and digits
 * joined by spaces, hyphens or underscores, so it starts and ends with a
 * letter or digit ("Go Example", "go-example", "go_example"). It mirrors the
 * backend's `applicationNamePattern`, so the form can say what is wrong
 * before the API refuses the whole payload.
 */
const APPLICATION_NAME_PATTERN = /^[A-Za-z0-9]+(?:[ _-]+[A-Za-z0-9]+)*$/;

/** Whether the API will accept this application name. */
export function isValidApplicationName(name: string): boolean {
  return APPLICATION_NAME_PATTERN.test(name.trim());
}
