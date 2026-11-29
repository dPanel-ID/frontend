import { BotMessageSquareIcon } from 'lucide-react';

import {
  IconApp,
  IconAppActive,
  IconCloud,
  IconCloudActive,
  IconGlobe,
  IconGlobeActive,
  IconHome,
  IconHomeActive,
  IconLoadBalancer,
  IconLoadBalancerActive,
  IconLock,
  IconLockActive,
  IconServer,
  IconServerActive,
} from '@/shared/presentation/icons';

import type { MenuGroup } from '../rules/types';

export const MENUS: MenuGroup[] = [
  {
    i18nKey: 'sidebar.workspace',
    children: [
      {
        id: 'dashboard',
        icon: IconHome,
        iconActive: IconHomeActive,
        i18nKey: 'sidebar.dashboard',
        url: '/dashboard',
      },
      {
        id: 'apps',
        icon: IconApp,
        iconActive: IconAppActive,
        i18nKey: 'sidebar.applications',
        url: '/applications',
      },
      {
        id: 'servers',
        icon: IconServer,
        iconActive: IconServerActive,
        i18nKey: 'sidebar.servers',
        url: '/servers',
      },
    ],
  },
  {
    i18nKey: 'sidebar.backend',
    children: [
      {
        id: 'lb',
        icon: IconLoadBalancer,
        iconActive: IconLoadBalancerActive,
        i18nKey: 'sidebar.loadBalancers',
        url: '/backend/load-balancers',
      },
      {
        id: 'ddns',
        icon: IconGlobe,
        iconActive: IconGlobeActive,
        i18nKey: 'sidebar.dDns',
        url: '/v2/backend/domain',
      },
      {
        id: 'cloudproj',
        icon: IconCloud,
        iconActive: IconCloudActive,
        i18nKey: 'sidebar.cloudProject',
        url: '/backend/cloud-projects',
      },
      {
        id: 'secretmgr',
        icon: IconLock,
        iconActive: IconLockActive,
        i18nKey: 'sidebar.secretMgr',
        url: '/backend/secret-managers/ssh-key',
      },
    ],
  },
  {
    i18nKey: 'sidebar.assistant',
    children: [
      {
        id: 'assistant',
        icon: BotMessageSquareIcon,
        i18nKey: 'sidebar.assistantChat',
        url: '/assistant',
      },
    ],
  },
];
