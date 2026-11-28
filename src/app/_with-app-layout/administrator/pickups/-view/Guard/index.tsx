import type { ReactNode } from 'react';

import { useNavigate } from '@tanstack/react-router';

import { useDevetekTranslations } from '@/services/i18n';

import { FallbackState } from '@/widgets/fallback-state';

import { useAdminPickupsDataModel } from '../../-model/pickups-data';
import { isAccessDenied } from '../../../-lib/access-error';
import { useAdminAccess } from '../../../-model/access';

interface GuardProps {
  children: ReactNode;
}

function Unauthorized() {
  const t = useDevetekTranslations();
  const navigate = useNavigate();

  return (
    <FallbackState.Unauthorized
      withCard
      ctaLabel={t('common.actions.backToDashboard')}
      ctaOnClick={() => navigate({ replace: true, to: '/dashboard' })}
    />
  );
}

/** Only dpanel-admin accounts see the page; the report loads after that. */
export function AccessGuard(props: GuardProps) {
  const access = useAdminAccess();

  if (access === 'checking') return null;
  if (access === 'denied') return <Unauthorized />;

  return <>{props.children}</>;
}

/** The API is the authority: a 401 or 403 shows the unauthorized state. */
export function ApiAccessGuard(props: GuardProps) {
  const denied = useAdminPickupsDataModel((s) => {
    const { report } = s;
    if (report.$status === 'failed') return isAccessDenied(report);
    if (report.$status === 'loading' && report.prevError) {
      return isAccessDenied(report.prevError);
    }
    return false;
  });

  if (denied) return <Unauthorized />;

  return <>{props.children}</>;
}
