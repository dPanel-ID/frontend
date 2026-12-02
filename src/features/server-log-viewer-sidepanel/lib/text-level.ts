/**
 * Reads a log line's level from its words, for lines whose pipeline level
 * says nothing (build output, apps that print errors to stdout).
 *
 * A word joined to a file name or path does not count: builds print names
 * such as Vite's "dist/assets/Error-CdK3x9.js", composer's
 * "symfony/error-handler" or "storage/logs/error.log". Kept in step with the
 * API's pkg/dlog, which levels the same lines for the CLI.
 */
export type TextLogLevel =
  'fatal' | 'error' | 'warn' | 'notice' | 'debug' | 'info';

const FATAL_WORDS = /\b(?:fatal|panic|critical|crit)\b/gi;
const ERROR_WORDS = /\b(?:error|err|failed|failure|denied|exception)\b/gi;
// npm's "npm ERR!", and a named error such as "TypeError: ..." or
// composer's "[ErrorException]".
const ERROR_MARKS = /\bERR!|\b[A-Z][A-Za-z]*(?:Error|Exception)(?::|\])/;
const WARN_WORDS = /\b(?:warn|warning)\b/gi;
const NOTICE_WORDS = /\b(?:notice|success|succeeded|started|stopped)\b/gi;
const DEBUG_WORDS = /\b(?:debug|trace|verbose)\b/gi;

const FILE_NAME_JOINER = /[/\\-]/;
const WORD_CHARACTER = /\w/;

/**
 * True when the word at [start, end) is part of a file name: a path
 * separator or dash on either side, or a dot and an extension after it.
 * A dot before it ("production.ERROR:") or one ending a sentence does not
 * count.
 */
function insideFileName(text: string, start: number, end: number) {
  const before = text[start - 1] ?? '';
  const after = text[end] ?? '';
  if (FILE_NAME_JOINER.test(before) || FILE_NAME_JOINER.test(after)) {
    return true;
  }
  return after === '.' && WORD_CHARACTER.test(text[end + 1] ?? '');
}

/** Whether pattern (global) matches a word of text outside file names. */
export function hasLevelWord(pattern: RegExp, text: string) {
  for (const match of text.matchAll(pattern)) {
    const start = match.index;
    if (!insideFileName(text, start, start + match[0].length)) return true;
  }
  return false;
}

export function levelFromText(text: string): TextLogLevel {
  if (hasLevelWord(FATAL_WORDS, text)) return 'fatal';
  if (ERROR_MARKS.test(text) || hasLevelWord(ERROR_WORDS, text)) {
    return 'error';
  }
  if (hasLevelWord(WARN_WORDS, text)) return 'warn';
  if (hasLevelWord(NOTICE_WORDS, text)) return 'notice';
  if (hasLevelWord(DEBUG_WORDS, text)) return 'debug';
  return 'info';
}
