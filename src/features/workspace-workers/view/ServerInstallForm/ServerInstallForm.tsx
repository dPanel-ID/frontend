import { useId, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';

import { useDevetekTranslations } from '@/services/i18n';

import { Button } from '@/shared/presentation/atoms/ButtonV2';
import { Input } from '@/shared/presentation/atoms/Input';
import { Spinner } from '@/shared/presentation/atoms/Spinner';

import { parseSlots } from '../../lib/agent-servers';
import type { AgentServerOption } from '../../lib/agent-servers';

import AgentServerPicker from './AgentServerPicker';

export interface ServerInstallChoice {
  server: AgentServerOption;
  /** 1-16, or undefined for the default. */
  slots?: number;
}

interface ServerInstallFormProps {
  /** Lists this workspace's servers; omitted lists the selected one's. */
  workspaceId?: string;
  /** Fields shown before the server, such as a shared worker's ID. */
  children?: ReactNode;
  /** False while the fields in children are not valid yet. */
  ready?: boolean;
  submitting: boolean;
  onSubmit: (choice: ServerInstallChoice) => void;
}

/**
 * Pick a server with a connected dPanel Agent, optionally the number of
 * jobs at once, and start the install there.
 */
export default function ServerInstallForm(props: ServerInstallFormProps) {
  const { children, onSubmit, ready = true, submitting, workspaceId } = props;
  const t = useDevetekTranslations('widget.workers.install.server');
  const labelId = useId();
  const slotsId = useId();
  const [server, setServer] = useState<AgentServerOption | null>(null);
  const [slotsText, setSlotsText] = useState('');
  const slots = parseSlots(slotsText);
  const canSubmit = ready && server != null && slots !== null && !submitting;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) return;
    onSubmit({ server, slots });
  };

  return (
    <form className="flex flex-col gap-4" noValidate onSubmit={handleSubmit}>
      <p className="text-sm leading-relaxed text-muted-foreground">
        {t('intro')}
      </p>
      {children}
      <div className="flex flex-col gap-1.5">
        <span id={labelId} className="text-sm font-semibold">
          {t('pick')}
        </span>
        <AgentServerPicker
          workspaceId={workspaceId}
          labelId={labelId}
          value={server}
          onChange={setServer}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={slotsId} className="text-sm font-semibold">
          {t('slots')}
        </label>
        <Input
          id={slotsId}
          value={slotsText}
          inputMode="numeric"
          placeholder="1"
          className="max-w-32"
          aria-invalid={slots === null}
          aria-describedby={`${slotsId}-hint`}
          onChange={(event) => setSlotsText(event.target.value)}
        />
        <p
          id={`${slotsId}-hint`}
          className={
            slots === null
              ? 'text-xs text-red-600 dark:text-red-400'
              : 'text-xs leading-relaxed text-muted-foreground'
          }
        >
          {slots === null ? t('slotsError') : t('slotsHint')}
        </p>
      </div>
      <Button asChild className="w-full" disabled={!canSubmit}>
        <button type="submit" disabled={!canSubmit}>
          {submitting ? <Spinner className="text-white" /> : t('submit')}
        </button>
      </Button>
    </form>
  );
}
