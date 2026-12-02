import { describe, expect, it } from 'vitest';

import type { DTOs } from '@/shared/api';

import {
  categoryLabel,
  childModuleIds,
  indexCatalogModules,
  installationVersion,
  isCreatedDatabaseModule,
  isDatabaseServerModule,
  isRuntimeModule,
  orderCategories,
} from './catalog-index';

describe('indexCatalogModules', () => {
  it('indexes category, icon and name by module ID', () => {
    const index = indexCatalogModules([
      {
        id: 'apisix',
        name: 'Apache APISIX',
        category: 'infrastructure',
        icon_url: '/v1/modules/apisix/icon',
      },
      { id: 'firewall', name: ' Firewall ', category: ' security ' },
    ] as DTOs.ModuleCatalogItemV1[]);

    expect(index.get('apisix')).toMatchObject({
      category: 'infrastructure',
      iconUrl: '/v1/modules/apisix/icon',
      name: 'Apache APISIX',
    });
    expect(index.get('firewall')?.category).toBe('security');
    expect(index.get('firewall')?.iconUrl).toBeUndefined();
  });

  it('is empty without a catalog', () => {
    expect(indexCatalogModules(undefined).size).toBe(0);
  });
});

describe('childModuleIds', () => {
  it('collects modules nested under a parent', () => {
    const index = indexCatalogModules([
      {
        id: 'mariadb',
        name: 'MariaDB',
        supported: true,
        children: [
          {
            id: 'mariadb-database',
            name: 'MariaDB Database',
            supported: true,
            parent: 'mariadb',
          },
        ],
      },
      { id: 'php', name: 'PHP', supported: true },
    ]);
    expect([...childModuleIds(index)]).toEqual(['mariadb-database']);
    expect(index.get('mariadb-database')?.parent).toBe('mariadb');
  });
});

describe('manifest-driven module facts', () => {
  const index = indexCatalogModules([
    {
      id: 'go',
      name: 'Go',
      module_type: 'runtime',
      aliases: ['golang'],
      version_input: 'golang_version',
    },
    { id: 'golang-tools', name: 'Go tools', aliases: ['go'] },
    {
      id: 'mariadb',
      name: 'MariaDB',
      module_type: 'database',
      version_input: 'mariadb_use_official_repo_version',
      children: [
        {
          id: 'mariadb-database',
          name: 'MariaDB Database',
          module_type: 'database',
          parent: 'mariadb',
        },
      ],
    },
    { id: 'zig', name: 'Zig', module_type: 'runtime' },
  ] as DTOs.ModuleCatalogItemV1[]);

  it('finds a module by alias, but never over another module ID', () => {
    expect(index.get('golang')?.id).toBe('go');
    expect(index.get('go')?.id).toBe('go');
  });

  it('reads the type from the manifest', () => {
    expect(isRuntimeModule(index.get('zig'))).toBe(true);
    expect(isRuntimeModule(index.get('mariadb'))).toBe(false);
    expect(isDatabaseServerModule(index.get('mariadb'))).toBe(true);
    expect(isCreatedDatabaseModule(index.get('mariadb-database'))).toBe(true);
    expect(isDatabaseServerModule(undefined)).toBe(false);
    expect(childModuleIds(index)).toEqual(new Set(['mariadb-database']));
  });

  it('reads an installed version through the version input', () => {
    expect(
      installationVersion('go', { golang_version: '1.27.4' }, index.get('go')),
    ).toBe('1.27.4');
    expect(
      installationVersion(
        'mariadb',
        { mariadb_use_official_repo_version: '11.8' },
        index.get('mariadb'),
      ),
    ).toBe('11.8');
    expect(installationVersion('rust', { rust_version: '1.91.0' })).toBe(
      '1.91.0',
    );
    expect(installationVersion('python', { pyenv_global: ['3.12.4'] })).toBe(
      '3.12.4',
    );
    expect(installationVersion('ruby', { default_ruby: '3.3.1' })).toBe(
      '3.3.1',
    );
    expect(installationVersion('docker', { other_version: '2' })).toBe('2');
    expect(installationVersion('ffmpeg', undefined)).toBe('');
  });

  it('names and orders categories from the module source', () => {
    const categories = [
      { id: 'language', title: 'Programming Languages Runtime', order: 20 },
      { id: 'database', title: 'Databases', order: 40 },
    ];
    expect(categoryLabel(categories, 'database')).toBe('Databases');
    expect(categoryLabel(categories, 'machine-learning')).toBe(
      'Machine Learning',
    );
    expect(
      orderCategories(categories, ['zeta', 'database', 'alpha', 'language']),
    ).toEqual(['language', 'database', 'alpha', 'zeta']);
  });
});
