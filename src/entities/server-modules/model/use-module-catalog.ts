import { useEffect, useMemo, useState } from 'react';

import { ApiModule } from '@/shared/api';
import type { Dto as CatalogData } from '@/shared/api/module.find';
import { apiDoGet } from '@/shared/libs/api-client';

import { indexCatalogModules } from '../lib/catalog-index';
import type { CatalogModuleLook } from '../lib/catalog-index';

/** How long one read of the catalog is shared by every page. */
const CATALOG_TTL_MS = 5 * 60 * 1000;

let cached:
  | { key: string; at: number; promise: Promise<CatalogData | undefined> }
  | undefined;

function workspaceKey() {
  try {
    return localStorage.getItem('organization_id') ?? '';
  } catch {
    return '';
  }
}

/**
 * Reads the module catalog once for every component of the page (and for
 * five minutes), since a list of servers would otherwise read it per card.
 * A failed read is not kept, so the next mount tries again.
 */
function loadCatalog(): Promise<CatalogData | undefined> {
  const key = workspaceKey();
  if (cached && cached.key === key && Date.now() - cached.at < CATALOG_TTL_MS) {
    return cached.promise;
  }
  const promise = apiDoGet<CatalogData>(ApiModule.Find.recipe())
    .then((response) =>
      response.$status === 'success' ? (response as CatalogData) : undefined,
    )
    .catch(() => undefined)
    .then((data) => {
      if (!data && cached?.promise === promise) cached = undefined;
      return data;
    });
  cached = { key, at: Date.now(), promise };
  return promise;
}

export interface ModuleCatalog {
  /** Modules by ID and alias; empty until the catalog is read. */
  index: Map<string, CatalogModuleLook>;
  categories: CatalogData['categories'];
  /** The catalog was read. */
  ready: boolean;
  /** The read finished, with the catalog or without it. */
  settled: boolean;
}

/**
 * The module catalog for pages that show installed modules without listing
 * the catalog themselves: names, icons, types and version inputs all come
 * from the module manifests.
 */
export function useModuleCatalog(): ModuleCatalog {
  const [state, setState] = useState<{
    data?: CatalogData;
    settled: boolean;
  }>({ settled: false });
  useEffect(() => {
    let active = true;
    void loadCatalog().then((data) => {
      if (active) setState({ data, settled: true });
    });
    return () => {
      active = false;
    };
  }, []);
  return useMemo(
    () => ({
      index: indexCatalogModules(state.data?.modules),
      categories: state.data?.categories,
      ready: Boolean(state.data),
      settled: state.settled,
    }),
    [state],
  );
}
