import { describe, expect, it } from 'vitest';

import { isValidApplicationName } from './application-name';

describe('isValidApplicationName', () => {
  it.each([
    ['My App', true],
    ['site', true],
    ['App 2', true],
    ['  Padded name  ', true],
    ['my-app', true],
    ['my_app', true],
    ['go-example', true],
    ['Go Example_2', true],
    ['my - app', true],
    ['-app', false],
    ['app-', false],
    ['_app', false],
    ['app_', false],
    ['my.app', false],
    ['my/app', false],
    ['my app!', false],
    ['café', false],
    ['', false],
    ['   ', false],
  ])('%j is valid: %s', (name, expected) => {
    expect(isValidApplicationName(name)).toBe(expected);
  });
});
