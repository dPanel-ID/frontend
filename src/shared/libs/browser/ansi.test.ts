import { describe, expect, it } from 'vitest';

import { stripTerminalEscapes } from './ansi';

const ESC = '\u001B';

describe('stripTerminalEscapes', () => {
  it.each([
    {
      name: 'a NestJS line with ESC bytes',
      input: `${ESC}[32m[Nest] 25  - ${ESC}[39m11/29/2026, 5:15:36 PM ${ESC}[32m    LOG${ESC}[39m ${ESC}[33m[Api:WebsocketRepository]${ESC}[39m ${ESC}[32mWebsocket Connect${ESC}[39m`,
      expected:
        '[Nest] 25  - 11/29/2026, 5:15:36 PM     LOG [Api:WebsocketRepository] Websocket Connect',
    },
    {
      name: 'a NestJS line whose ESC bytes were lost',
      input:
        '[32m[Nest] 25  - [39m11/29/2026, 5:15:36 PM [32m    LOG[39m [33m[Api:WebsocketRepository][39m [32mWebsocket Connect[39m',
      expected:
        '[Nest] 25  - 11/29/2026, 5:15:36 PM     LOG [Api:WebsocketRepository] Websocket Connect',
    },
    {
      name: 'combined and reset SGR codes',
      input: `${ESC}[1;33mwarn${ESC}[0m [1;31merror[0m ${ESC}[m.`,
      expected: 'warn error .',
    },
    {
      name: 'cursor and erase sequences',
      input: `${ESC}[2K${ESC}[1Gstep 3/5${ESC}[?25l`,
      expected: 'step 3/5',
    },
    {
      name: 'an OSC hyperlink ended by BEL and by ESC \\',
      input: `${ESC}]8;;https://example.com\u0007link${ESC}]8;;${ESC}\\ done`,
      expected: 'link done',
    },
    {
      name: 'plain brackets',
      input: '[INFO] [Api:WebsocketRepository] [1/3] [m4] array[0] [32] ok',
      expected: '[INFO] [Api:WebsocketRepository] [1/3] [m4] array[0] [32] ok',
    },
    { name: 'an empty string', input: '', expected: '' },
  ])('cleans $name', ({ input, expected }) => {
    expect(stripTerminalEscapes(input)).toBe(expected);
  });
});
