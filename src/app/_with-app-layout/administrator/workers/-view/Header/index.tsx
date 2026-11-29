import { CpuIcon } from 'lucide-react';

import { useDevetekTranslations } from '@/services/i18n';

import { Breadcrumb } from '@/shared/presentation/molecules/Breadcrumb';
import { FlowHero } from '@/shared/presentation/organisms/FlowHero';

/** Page opening, matching the other administrator pages. */
export default function Header() {
  const t = useDevetekTranslations();

  return (
    <FlowHero
      accent="sky"
      icon={CpuIcon}
      headnote={
        <Breadcrumb
          items={[
            { text: t('sidebar.dashboard'), url: '/dashboard' },
            { text: t('page.adminWorkers.breadcrumbProfile'), url: '/profile' },
            { text: t('page.adminWorkers.breadcrumbAdmin') },
          ]}
        />
      }
      badge={t('page.adminWorkers.badge')}
      title={t('page.adminWorkers.headerTitle')}
      description={t('page.adminWorkers.headerDesc')}
    />
  );
}
