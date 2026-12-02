import LogoGeneric from '@/shared/assets/server-modules/module-generic.svg';

/**
 * The logo of a module: the icon its manifest ships (served by the module
 * catalog as icon_url), or a neutral mark. The frontend bundles no module
 * logo, so a module added to the module source shows its own icon.
 */
export function resolveServerModuleLogo(module: { logoUrl?: string }) {
  return module.logoUrl || LogoGeneric;
}

/** The neutral module mark, for an icon that fails to load. */
export const GENERIC_SERVER_MODULE_LOGO = LogoGeneric;
