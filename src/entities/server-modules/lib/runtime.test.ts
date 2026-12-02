import { describe, expect, it } from 'vitest';

import type { DTOs } from '@/shared/api';

import { indexCatalogModules } from './catalog-index';
import { runtimeInstaller } from './runtime';

// The type comes from the module manifests: rust and zig need no code here.
const catalog = indexCatalogModules([
  { id: 'nodejs', name: 'nodejs', module_type: 'runtime' },
  { id: 'php', name: 'php', module_type: 'runtime' },
  { id: 'python', name: 'python', module_type: 'runtime' },
  { id: 'rust', name: 'rust', module_type: 'runtime' },
  { id: 'redis', name: 'redis', module_type: 'database' },
  { id: 'mariadb', name: 'mariadb', module_type: 'database' },
] as DTOs.ModuleCatalogItemV1[]);

describe('runtimeInstaller', () => {
  it.each([
    [{ module_name: 'nodejs', installation_key: 'nodejs@24.22.3:mise' }, 'new'],
    [{ module_name: 'php', installation_key: 'php@8.4:mise' }, 'new'],
    [{ module_name: 'rust', installation_key: 'rust@1.91.0:mise' }, 'new'],
    [
      { module_name: 'nodejs', installation_key: 'nodejs@26.13.0:system' },
      'previous',
    ],
    [
      { module_name: 'python', installation_key: 'python@3.12.4:application' },
      'previous',
    ],
    [{ module_name: 'redis', installation_key: 'redis' }, null],
    [{ module_name: 'mariadb', installation_key: 'mariadb@11.4:system' }, null],
    [{ module_name: 'unknown', installation_key: 'unknown@1:mise' }, null],
  ])('reads %j', (installation, want) => {
    expect(
      runtimeInstaller(installation, catalog.get(installation.module_name)),
    ).toBe(want);
  });
});
