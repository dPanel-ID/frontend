import { useState } from 'react';

import {
  CheckIcon,
  CopyIcon,
  KeyRoundIcon,
  ShieldQuestionIcon,
  XIcon,
} from 'lucide-react';

import { useDevetekTranslations } from '@/services/i18n';

import { cn } from '@/shared/libs/tailwind/cn';
import { Button } from '@/shared/presentation/atoms/ButtonV2';
import { PasswordInput } from '@/shared/presentation/atoms/PasswordInput';
import { Spinner } from '@/shared/presentation/atoms/Spinner';

import type { ChatAction, ChatSecret } from '../../../rules/types';

const ACTION_STATUS_TONE: Record<ChatAction['status'], string> = {
  pending: 'border-amber-400/40 bg-amber-500/10',
  deciding: 'border-sky-400/40 bg-sky-500/10',
  running: 'border-sky-400/40 bg-sky-500/10',
  executed: 'border-emerald-400/40 bg-emerald-500/10',
  rejected: 'border-neutral-400/40 bg-neutral-500/10',
  failed: 'border-red-400/40 bg-red-500/10',
  expired: 'border-neutral-400/40 bg-neutral-500/10',
};

export interface ActionCardProps {
  action: ChatAction;
  onDecide?: (
    action: ChatAction,
    approve: boolean,
    secrets?: Record<string, string>,
  ) => void;
  disabled?: boolean;
}

/**
 * A change the assistant proposed; nothing happens until it is approved.
 * Pending cards live in the approval dock, decided ones in the transcript.
 */
export default function ActionCard(props: ActionCardProps) {
  const { action, onDecide, disabled } = props;

  const t = useDevetekTranslations();
  // Secret input values stay in this card until approval sends them; they
  // never go into the conversation.
  const [secretValues, setSecretValues] = useState<Record<string, string>>({});
  const secretInputs = action.secretInputs ?? [];
  const secretsComplete = secretInputs.every(
    (input) => (secretValues[input.name] ?? '') !== '',
  );

  return (
    <div
      className={cn(
        'mt-1 flex flex-col gap-2 rounded-xl border px-3 py-2 text-sm',
        ACTION_STATUS_TONE[action.status],
      )}
    >
      <p className="flex items-start gap-2">
        <ShieldQuestionIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
        <span className="font-medium">
          {t(`sidepanel.aiAssistant.action.${action.status}`)}
        </span>
      </p>
      <p className="break-words text-primary">{action.summary}</p>
      {action.status === 'pending' && secretInputs.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-xs text-muted-foreground">
            {t('sidepanel.aiAssistant.action.secretInputsHint')}
          </p>
          {secretInputs.map((input) => (
            <label key={input.name} className="flex flex-col gap-1">
              <span className="text-xs font-medium">{input.label}</span>
              <PasswordInput
                value={secretValues[input.name] ?? ''}
                onChange={(event) =>
                  setSecretValues((current) => ({
                    ...current,
                    [input.name]: event.target.value,
                  }))
                }
                revealLabel={t('sidepanel.aiAssistant.action.revealSecret')}
                hideLabel={t('sidepanel.aiAssistant.action.hideSecret')}
              />
            </label>
          ))}
        </div>
      )}
      {action.status === 'pending' && onDecide && (
        <div className="flex gap-2">
          <Button
            size="sm"
            disabled={disabled || !secretsComplete}
            aria-label={t('sidepanel.aiAssistant.action.approveNamed', {
              summary: action.summary,
            })}
            onClick={() => {
              const values = secretInputs.length > 0 ? secretValues : undefined;
              setSecretValues({});
              onDecide(action, true, values);
            }}
          >
            <CheckIcon aria-hidden />
            {t('sidepanel.aiAssistant.action.approve')}
          </Button>
          <Button
            size="sm"
            buttonColor="secondary"
            disabled={disabled}
            aria-label={t('sidepanel.aiAssistant.action.rejectNamed', {
              summary: action.summary,
            })}
            onClick={() => onDecide(action, false)}
          >
            <XIcon aria-hidden />
            {t('sidepanel.aiAssistant.action.reject')}
          </Button>
        </div>
      )}
      {action.status === 'deciding' && (
        <span
          className="flex items-center gap-2 text-muted-foreground"
          role="status"
        >
          <Spinner classNameWrapper="w-max size-4" />
          {t('sidepanel.aiAssistant.action.working')}
        </span>
      )}
      {action.secrets && action.secrets.length > 0 && (
        <SecretList secrets={action.secrets} />
      )}
    </div>
  );
}

/** Generated secrets, shown once; the server keeps no copy. */
function SecretList(props: { secrets: ChatSecret[] }) {
  const { secrets } = props;

  const t = useDevetekTranslations();

  return (
    <div
      className="flex flex-col gap-2 rounded-lg border border-amber-400/50 bg-amber-500/10 p-2"
      role="alert"
    >
      <p className="flex items-center gap-2 font-medium">
        <KeyRoundIcon className="size-4 shrink-0" aria-hidden />
        {t('sidepanel.aiAssistant.action.secretsTitle')}
      </p>
      <ul className="flex flex-col gap-1.5">
        {secrets.map((secret) => (
          <SecretRow key={secret.name} secret={secret} />
        ))}
      </ul>
      <p className="text-xs text-muted-foreground">
        {t('sidepanel.aiAssistant.action.secretsHint')}
      </p>
    </div>
  );
}

function SecretRow(props: { secret: ChatSecret }) {
  const { secret } = props;

  const t = useDevetekTranslations();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(secret.value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard access can be refused; the value stays selectable.
    }
  };

  return (
    <li className="flex flex-col gap-1">
      <span className="text-xs text-muted-foreground">
        {secret.label} ({secret.name})
      </span>
      <div className="flex items-center gap-2">
        <code className="min-w-0 flex-1 select-all break-all rounded bg-black/5 px-1.5 py-1 font-mono text-xs dark:bg-white/10">
          {secret.value}
        </code>
        <Button
          size="sm"
          buttonColor="secondary"
          onClick={handleCopy}
          aria-label={`${t('sidepanel.aiAssistant.action.copy')} ${secret.label}`}
        >
          {copied ? <CheckIcon aria-hidden /> : <CopyIcon aria-hidden />}
          {copied
            ? t('sidepanel.aiAssistant.action.copied')
            : t('sidepanel.aiAssistant.action.copy')}
        </Button>
      </div>
    </li>
  );
}
