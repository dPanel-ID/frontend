import { useEffect, useRef, useState } from 'react';

/** How long a "Copied" confirmation stays. */
const COPIED_MS = 1_800;

/**
 * Copies text to the clipboard and says so for a moment. `copied` is the
 * count of lines (or 1) last copied, 0 when nothing was copied recently.
 */
export function useCopyText() {
  const [copied, setCopied] = useState(0);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async (text: string, count = 1) => {
    if (!text) return;
    try {
      // Missing outside a secure context; the catch below covers it.
      await navigator.clipboard.writeText(text);
    } catch {
      return;
    }
    setCopied(count);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(0), COPIED_MS);
  };

  return { copied, copy };
}
