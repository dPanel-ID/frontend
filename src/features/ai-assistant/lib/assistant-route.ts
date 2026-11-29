/** Where the full-page assistant lives. */
export const ASSISTANT_PATH = '/assistant';

/**
 * True on the full-page assistant and anything under it, where the floating
 * "Ask dPanel" button would only open a second copy of the same chat.
 */
export function isAssistantPath(pathname: string): boolean {
  return (
    pathname === ASSISTANT_PATH || pathname.startsWith(`${ASSISTANT_PATH}/`)
  );
}
