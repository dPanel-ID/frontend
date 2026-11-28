import { TimerIcon } from 'lucide-react';

import { useDevetekTranslations } from '@/services/i18n';

import { Breadcrumb } from '@/shared/presentation/molecules/Breadcrumb';
import { FlowHero } from '@/shared/presentation/organisms/FlowHero';

/** Page opening, matching the other administrator pages. */
export default function Header() {
  const t = useDevetekTranslations();

  return (
    <FlowHero
      accent="sky"
      icon={TimerIcon}
      headnote={
        <Breadcrumb
          items={[
            { text: t('sidebar.dashboard'), url: '/dashboard' },
            { text: t('page.adminPickups.breadcrumbProfile'), url: '/profile' },
            { text: t('page.adminPickups.breadcrumbAdmin') },
          ]}
        />
      }
      badge={t('page.adminPickups.badge')}
      title={t('page.adminPickups.headerTitle')}
      description={t('page.adminPickups.headerDesc')}
    />
  );
}
