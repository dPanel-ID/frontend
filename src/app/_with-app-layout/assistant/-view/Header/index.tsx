import { BotMessageSquareIcon } from 'lucide-react';

import { useDevetekTranslations } from '@/services/i18n';

import { Breadcrumb } from '@/shared/presentation/molecules/Breadcrumb';
import { FlowHero } from '@/shared/presentation/organisms/FlowHero';

/** Page opening, as on every other dPanel page. */
export default function Header() {
  const t = useDevetekTranslations();

  return (
    <FlowHero
      accent="sky"
      icon={BotMessageSquareIcon}
      headnote={
        <Breadcrumb
          items={[
            { text: t('sidebar.dashboard'), url: '/dashboard' },
            { text: t('sidebar.assistant') },
          ]}
        />
      }
      title={t('page.assistant.headerTitle')}
      description={t('page.assistant.headerDescription')}
    />
  );
}
