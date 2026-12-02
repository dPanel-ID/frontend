import { useState } from 'react';

import { useDevetekTranslations } from '@/services/i18n';
import { useToaster } from '@/services/toaster';

import { ApiApplication } from '@/shared/api';
import useHandler from '@/shared/libs/react-hooks/useHandler';

import {
  toBuildRefusal,
  toWorkflowFileView,
  toWorkflowPullRequestView,
} from '../-lib/build-location';
import type {
  BuildRefusal,
  WorkflowFileView,
  WorkflowPullRequestView,
} from '../-lib/build-location';

export interface BuildWorkflowState {
  pending: 'pull_request' | 'file' | null;
  /** The answer of the last pull request request. */
  result: WorkflowPullRequestView | null;
  /** The file shown for copy-paste, from either action. */
  file: WorkflowFileView | null;
  /** Why the last action was refused, with the API's next step. */
  error: BuildRefusal | null;
}

interface Params {
  applicationId: string;
  workflowPath: string;
  /** Re-reads the setting, whose workflow state the pull request changes. */
  onChanged: () => void;
}

const INITIAL: BuildWorkflowState = {
  pending: null,
  result: null,
  file: null,
  error: null,
};

/**
 * Gets the workflow file into the repository: by a pull request dPanel
 * opens, or, when dPanel may not open one, by showing the file to copy.
 */
export default function useBuildWorkflow(params: Params) {
  const { applicationId, onChanged, workflowPath } = params;
  const t = useDevetekTranslations(
    'page.applicationDetail.buildLocation.workflow',
  );
  const [openToaster] = useToaster();
  const [state, setState] = useState<BuildWorkflowState>(INITIAL);

  const openPullRequest = useHandler(async () => {
    setState((current) => ({
      ...current,
      pending: 'pull_request',
      error: null,
    }));
    const response = await ApiApplication.BuildWorkflow.PullRequest.$Id.doPost({
      applicationId,
    });

    if (response.$status === 'failed') {
      const refusal = toBuildRefusal(response.error, t('failed'));
      setState((current) => ({ ...current, pending: null, error: refusal }));
      openToaster({
        variant: 'error',
        title: t('failedTitle'),
        message: refusal.message,
      });
      return;
    }

    const result = toWorkflowPullRequestView(response, workflowPath);
    setState({
      pending: null,
      result,
      file: result.delivery === 'manual' ? result.file : null,
      error: null,
    });

    if (result.delivery === 'pull_request') {
      openToaster({ variant: 'success', message: t('pullRequestOpened') });
      onChanged();
    } else if (result.delivery === 'present') {
      openToaster({ variant: 'success', message: t('alreadyPresent') });
      onChanged();
    }
  });

  const showFile = useHandler(async () => {
    setState((current) => ({ ...current, pending: 'file', error: null }));
    const response = await ApiApplication.BuildWorkflow.$Id.doGet({
      applicationId,
    });

    if (response.$status === 'failed') {
      const refusal = toBuildRefusal(response.error, t('failed'));
      setState((current) => ({ ...current, pending: null, error: refusal }));
      return;
    }

    const file = toWorkflowFileView(response, workflowPath);
    setState((current) => ({
      ...current,
      pending: null,
      file,
      error: file
        ? null
        : { message: t('fileEmpty'), reason: '', action: null },
    }));
  });

  const hideFile = useHandler(() => {
    setState((current) => ({ ...current, file: null }));
  });

  return { state, openPullRequest, showFile, hideFile };
}
