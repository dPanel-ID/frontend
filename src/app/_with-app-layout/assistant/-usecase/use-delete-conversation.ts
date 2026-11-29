import { useEffect, useRef, useState } from 'react';

import { useDialog } from '@/services/dialog';
import { useDevetekTranslations } from '@/services/i18n';
import { useToaster } from '@/services/toaster';

import { forgetStoredConversation } from '@/features/ai-assistant';

import { ApiAi } from '@/shared/api';
import {
  getApiErrorDetail,
  getApiErrorStatus,
} from '@/shared/libs/api-client/lib/error';
import useHandler from '@/shared/libs/react-hooks/useHandler';

import type { HistoryItem } from '../-rules/history';

/** How long a failed delete stays on screen: long enough to read it. */
const ERROR_TOAST_MS = 8000;

interface Params {
  /** The conversation is gone (deleted now, or already): drop its row. */
  onRemoved: (conversationId: string) => void;
}

/**
 * Asks before deleting a conversation from the history, then deletes it.
 *
 * A 404 means it is already gone, so its row goes too. A 409 means a turn is
 * still running: the row stays and the API's message says to try later.
 */
export default function useDeleteConversation(params: Params) {
  const { onRemoved } = params;

  const t = useDevetekTranslations('page.assistant.history.delete');
  const [openDialog] = useDialog();
  const [openToaster] = useToaster();
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // The dialog keeps the handler it opened with; read the latest callback.
  const refOnRemoved = useRef(onRemoved);
  useEffect(() => {
    refOnRemoved.current = onRemoved;
  });

  const remove = (conversationId: string) => {
    forgetStoredConversation(conversationId);
    refOnRemoved.current(conversationId);
  };

  const handleDelete = async (item: HistoryItem, title: string) => {
    setDeletingId(item.id);
    try {
      const response = await ApiAi.Conversations.$Id.Delete.doDelete({
        conversationId: item.id,
      });

      if (response.$status === 'success') {
        remove(item.id);
        openToaster({ variant: 'success', message: t('deleted', { title }) });
        return;
      }

      const status = getApiErrorStatus(response.error);

      if (status === 404) {
        remove(item.id);
        openToaster({ variant: 'info', message: t('alreadyGone', { title }) });
        return;
      }

      if (status === 409) {
        openToaster({
          variant: 'warning',
          message: getApiErrorDetail(response.error) || t('stillWorking'),
          duration: ERROR_TOAST_MS,
        });
        return;
      }

      openToaster({
        variant: 'error',
        title: t('failedTitle', { title }),
        message: getApiErrorDetail(response.error),
        duration: ERROR_TOAST_MS,
      });
    } finally {
      setDeletingId(null);
    }
  };

  const requestDelete = useHandler((item: HistoryItem, title: string) => {
    openDialog({
      title: t('confirmTitle'),
      content: t('confirmDescription', { title }),
      variant: 'error',
      actions: [
        {
          label: t('confirm'),
          isPrimary: true,
          isDestructive: true,
          onClick: () => handleDelete(item, title),
        },
        { label: t('cancel') },
      ],
    });
  });

  return { requestDelete, deletingId };
}
