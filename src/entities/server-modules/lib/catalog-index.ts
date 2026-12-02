import type { DTOs } from '@/shared/api';

/**
 * What the module catalog says about a module. The catalog (the iac-modules
 * manifests) is the only source of a module's name, icon, category, type and
 * version input: the frontend names no module itself.
 */
export interface CatalogModuleLook {
  id?: string;
  category?: string;
  description?: string;
  iconUrl?: string;
  name?: string;
  /** Set on a child module, offered only from its parent. */
  parent?: string;
  /** runtime, database, container, cluster, router, firewall or tool. */
  moduleType?: string;
  /** The input that holds the version the module installs. */
  versionInput?: string;
  aliases?: string[];
}

/**
 * Indexes the catalog by module ID, and by alias where no module has that
 * ID (golang finds go).
 */
export function indexCatalogModules(
  modules: DTOs.ModuleCatalogItemV1[] | undefined,
): Map<string, CatalogModuleLook> {
  const index = new Map<string, CatalogModuleLook>();
  const all: CatalogModuleLook[] = [];
  const add = (module: DTOs.ModuleCatalogItemV1, parent?: string) => {
    if (!module.id) return;
    const look: CatalogModuleLook = {
      id: module.id,
      category: module.category?.trim() || undefined,
      description: module.description?.trim() || undefined,
      iconUrl: module.icon_url?.trim() || undefined,
      name: module.name.trim() || undefined,
      parent: module.parent?.trim() || parent,
      moduleType: module.module_type?.trim() || undefined,
      versionInput: module.version_input?.trim() || undefined,
      aliases: module.aliases ?? [],
    };
    index.set(module.id, look);
    all.push(look);
  };
  for (const module of modules ?? []) {
    add(module);
    for (const child of module.children ?? []) add(child, module.id);
  }
  for (const look of all) {
    for (const alias of look.aliases ?? []) {
      if (!index.has(alias)) index.set(alias, look);
    }
  }
  return index;
}

/** IDs of child modules, which are shown under their parent only. */
export function childModuleIds(
  index: Map<string, CatalogModuleLook>,
): Set<string> {
  const ids = new Set<string>();
  for (const [id, look] of index) {
    if (look.parent && look.id === id) ids.add(id);
  }
  return ids;
}

/** A language runtime installed by the runtime installer. */
export function isRuntimeModule(look?: CatalogModuleLook) {
  return look?.moduleType === 'runtime';
}

/** A database server engine, such as MariaDB. */
export function isDatabaseServerModule(look?: CatalogModuleLook) {
  return look?.moduleType === 'database' && !look.parent;
}

/** One database created on a database server. */
export function isCreatedDatabaseModule(look?: CatalogModuleLook) {
  return look?.moduleType === 'database' && Boolean(look.parent);
}

export function titleizeModuleValue(value: string) {
  return value
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

/**
 * The label of a category group: the module source's title, or the ID with
 * a capital letter for a category it does not name.
 */
export function categoryLabel(
  categories: DTOs.ModuleCategoryV1[] | undefined,
  id: string,
) {
  return (
    categories?.find((category) => category.id === id)?.title ||
    titleizeModuleValue(id)
  );
}

/** Category IDs in the module source's order; unnamed ones last, by name. */
export function orderCategories(
  categories: DTOs.ModuleCategoryV1[] | undefined,
  ids: Iterable<string>,
) {
  const order = new Map(
    (categories ?? []).map((category, index) => [
      category.id,
      category.order ?? index,
    ]),
  );
  return Array.from(new Set(ids)).sort((left, right) => {
    const a = order.get(left) ?? Number.MAX_SAFE_INTEGER;
    const b = order.get(right) ?? Number.MAX_SAFE_INTEGER;
    return a === b ? left.localeCompare(right) : a - b;
  });
}

/**
 * Previous-installer variables that held a version before modules recorded
 * their version input (rbenv's default_ruby, pyenv's pyenv_global). They
 * belong to retired installers, so the list is closed.
 */
const LEGACY_VERSION_KEYS = ['default_ruby', 'pyenv_global'];

function versionText(value: unknown) {
  if (value == null) return '';
  if (Array.isArray(value)) return String(value[0] ?? '').trim();
  return String(value).trim();
}

/**
 * The version of one installation: the module's version input, then
 * `<module>_version`, then a previous installer's variable, then any
 * `*_version` variable.
 */
export function installationVersion(
  moduleName: string | undefined,
  variables: Record<string, unknown> | undefined,
  look?: CatalogModuleLook,
) {
  const values = variables ?? {};
  const keys = [
    look?.versionInput,
    moduleName ? `${moduleName}_version` : undefined,
    ...LEGACY_VERSION_KEYS,
  ];
  for (const key of keys) {
    if (!key) continue;
    const version = versionText(values[key]);
    if (version) return version;
  }
  for (const [key, value] of Object.entries(values)) {
    if (!key.endsWith('_version')) continue;
    const version = versionText(value);
    if (version) return version;
  }
  return '';
}
