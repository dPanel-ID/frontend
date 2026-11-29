// OSC: ESC ] ... ended by BEL or ESC \ (e.g. hyperlinks and window titles).
const OSC = '\\u001B\\][^\\u0007\\u001B]*(?:\\u0007|\\u001B\\\\)';
// CSI: ESC [ (or the 8-bit CSI byte) with parameters, ending in a final byte.
const CSI = '(?:\\u001B\\[|\\u009B)[0-?]*[ -/]*[@-~]';
// Any other two-byte escape, e.g. ESC ( B or ESC =.
const SHORT_ESCAPE = '\\u001B[ -/]*[0-~]';
// A colour code whose ESC byte was lost on the way, e.g. "[32m" or "[1;33m".
// Only bare SGR codes with a number match, so "[INFO]", "[m4]" and
// "[Api:Repository]" stay.
const BARE_SGR = '\\[\\d{1,3}(?:;\\d{1,3})*m';

const TERMINAL_ESCAPES = new RegExp(
  `${OSC}|${CSI}|${SHORT_ESCAPE}|${BARE_SGR}`,
  'g',
);

/**
 * Removes terminal escape sequences (colours, cursor moves, hyperlinks) from
 * a line written for a terminal, such as a NestJS or Docker log line, so the
 * text reads as plain text.
 */
export function stripTerminalEscapes(text: string) {
  if (!text) return text;
  return text.replace(TERMINAL_ESCAPES, '');
}
