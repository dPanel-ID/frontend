import type { DTOs } from '@/shared/api';

import { resolveServerModuleLogo } from '../config/registry';

import {
  installationVersion,
  isCreatedDatabaseModule,
  isDatabaseServerModule,
} from './catalog-index';
import type { CatalogModuleLook } from './catalog-index';

type Catalog = Map<string, CatalogModuleLook> | undefined;

/** Installations of database server engines, such as MariaDB. */
export function countDatabaseServers(
  modules: DTOs.ModuleInstallationV1[],
  catalog: Catalog,
) {
  return modules.filter((module) =>
    isDatabaseServerModule(catalog?.get(module.module_name)),
  ).length;
}

/** Databases created on a database server, one installation each. */
export function countCreatedDatabases(
  modules: DTOs.ModuleInstallationV1[],
  catalog: Catalog,
) {
  return modules.filter((module) =>
    isCreatedDatabaseModule(catalog?.get(module.module_name)),
  ).length;
}

/** One module with every installation of it on a server. */
export type OverviewModuleGroup = {
  id: string;
  name: string;
  logoUrl: string;
  installations: DTOs.ModuleInstallationV1[];
  /** What tells the first installation apart, such as its version. */
  instanceLabel: string;
};

/** Groups installations by module so "PHP 8.3, 8.4" is one chip. */
export function groupModules(
  modules: DTOs.ModuleInstallationV1[],
  catalog?: Catalog,
) {
  const groups = new Map<string, OverviewModuleGroup>();

  for (const module of modules) {
    const moduleName = module.module_name || module.name;
    if (!moduleName) continue;

    const existing = groups.get(moduleName);
    if (existing) {
      existing.installations.push(module);
      continue;
    }

    const look = catalog?.get(moduleName);
    groups.set(moduleName, {
      id: moduleName,
      name: look?.name || module.display_name || module.name || moduleName,
      logoUrl: resolveServerModuleLogo({ logoUrl: look?.iconUrl }),
      installations: [module],
      instanceLabel: '',
    });
  }

  return Array.from(groups.values())
    .map((group) => {
      const installations = group.installations.sort((left, right) =>
        moduleInstanceLabel(left, catalog).localeCompare(
          moduleInstanceLabel(right, catalog),
        ),
      );
      return {
        ...group,
        installations,
        instanceLabel: moduleInstanceLabel(installations[0], catalog),
      };
    })
    .sort((left, right) => left.name.localeCompare(right.name));
}

/** The version, installation key or status that tells one install apart. */
export function moduleInstanceLabel(
  module?: DTOs.ModuleInstallationV1,
  catalog?: Catalog,
) {
  if (!module) return 'Default';

  const version = installationVersion(
    module.module_name,
    module.variables,
    catalog?.get(module.module_name),
  );
  if (version) return version;

  const key = module.installation_key || module.module_name;
  if (key && key !== module.module_name) return key;

  return module.status && module.status !== 'installed'
    ? module.status
    : 'Default';
}
