import { isRuntimeModule } from './catalog-index';
import type { CatalogModuleLook } from './catalog-index';

/**
 * Which runtime installer a language module installation comes from. The
 * new runtime (installed once per server, prebuilt) records keys ending in
 * ":mise"; the previous installers (nvm, pyenv, rbenv, the Go, Bun and uv
 * roles, apt PHP) recorded ":system". Users only ever see "new runtime" and
 * "previous runtime". Whether a module is a language runtime comes from its
 * manifest (module_type runtime).
 */
export type RuntimeInstaller = 'new' | 'previous';

export function runtimeInstaller(
  installation: {
    module_name?: string;
    installation_key?: string;
  },
  look: CatalogModuleLook | undefined,
): RuntimeInstaller | null {
  if (!isRuntimeModule(look)) return null;
  const key = installation.installation_key ?? '';
  if (key.endsWith(':mise')) return 'new';
  if (key.endsWith(':system') || key.endsWith(':application'))
    return 'previous';
  return null;
}
