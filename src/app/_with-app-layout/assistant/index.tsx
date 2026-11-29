import { useCallback } from 'react';

import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { zodValidator } from '@tanstack/zod-adapter';

import { schemaQueryString } from './-rules/qs';
import type { NavigateToConversation } from './-usecase/use-active-conversation';
import AssistantView from './-view';

export const Route = createFileRoute('/_with-app-layout/assistant/')({
  head: () => ({
    meta: [{ title: 'Assistant | dnocs' }],
  }),
  component: AssistantPage,
  validateSearch: zodValidator(schemaQueryString),
});

function AssistantPage() {
  const { c } = Route.useSearch();
  const navigate = useNavigate({ from: '/assistant/' });

  const navigateToConversation = useCallback<NavigateToConversation>(
    (conversationId, options) => {
      void navigate({
        search: conversationId ? { c: conversationId } : {},
        replace: options.replace,
      });
    },
    [navigate],
  );

  return (
    <AssistantView
      urlConversationId={c ?? null}
      navigate={navigateToConversation}
    />
  );
}
