import type { ReactNode } from 'react';

import { useNavigate } from '@tanstack/react-router';

import { useDevetekTranslations } from '@/services/i18n';

import { FallbackState } from '@/widgets/fallback-state';

import { useAdminWorkersDataModel } from '../../-model/workers-data';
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

/** Only dpanel-admin accounts see the page; the list loads after that. */
export function AccessGuard(props: GuardProps) {
  const access = useAdminAccess();

  if (access === 'checking') return null;
  if (access === 'denied') return <Unauthorized />;

  return <>{props.children}</>;
}

/** The API is the authority: a 401 or 403 shows the unauthorized state. */
export function ApiAccessGuard(props: GuardProps) {
  const denied = useAdminWorkersDataModel((s) => {
    const { pool } = s;
    if (pool.$status === 'failed') return isAccessDenied(pool);
    if (pool.$status === 'loading' && pool.prevError) {
      return isAccessDenied(pool.prevError);
    }
    return false;
  });

  if (denied) return <Unauthorized />;

  return <>{props.children}</>;
}
