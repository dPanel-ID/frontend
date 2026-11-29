import { describe, expect, it } from 'vitest';

import { isAssistantPath } from './assistant-route';

describe('isAssistantPath', () => {
  it.each([
    ['/assistant', true],
    ['/assistant/', true],
    ['/assistant/chat', true],
    ['/assistants', false],
    ['/servers', false],
    ['/docs/assistant', false],
  ])('%s -> %s', (pathname, expected) => {
    expect(isAssistantPath(pathname)).toBe(expected);
  });
});
