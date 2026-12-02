import { resolveServerModuleLogo } from '@/entities/server-modules/config/registry';
import type { ServerModule } from '@/entities/server-modules/model/types';

import type { DTOs } from '@/shared/api';

import { titleizeModuleValue } from './catalog-index';

export { titleizeModuleValue };

/** A catalog module as the module pages show it; all from its manifest. */
export function toServerModuleFromCatalog(
  module: DTOs.ModuleCatalogItemV1,
  refName?: string,
  resolvedCommit?: string,
): ServerModule {
  const category = module.category?.trim() || 'utilities';
  return {
    category: [category],
    platform: module.platforms?.length ? module.platforms : ['vm'],
    id: module.id,
    installerName: module.id,
    installerType: category,
    name: module.name.trim() || titleizeModuleValue(module.id),
    description: module.description || '',
    logoUrl: resolveServerModuleLogo({ logoUrl: module.icon_url }),
    has_submodule: module.module_type === 'runtime',
    moduleType: module.module_type,
    versionInput: module.version_input,
    aliases: module.aliases,
    versionParts: module.runtime?.version_parts || undefined,
    actions: module.actions,
    source: 'catalog',
    refName,
    resolvedCommit,
    installation: module.installation,
    installations: module.installations,
    installationStatus: module.installation?.status,
    parent: module.parent,
    children: module.children?.map((child) =>
      toServerModuleFromCatalog(child, refName, resolvedCommit),
    ),
  };
}
