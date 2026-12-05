// @vitest-environment jsdom

import { renderHook } from '@testing-library/react/dist/@testing-library/react.pure.esm.js';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useApiGet } from '@/shared/libs/api-client';
import type { Response } from '@/shared/libs/api-client/rules/types';

import * as ApiHostGroupOperationExecution from './host-group.operation.execution.$operationId.$machineId';

vi.mock('@/shared/libs/api-client', () => ({
  useApiGet: vi.fn(),
}));

const mockedUseApiGet = vi.mocked(useApiGet);

function buildSafeDetail() {
  return {
    execution: {
      id: 'execution-1',
      type: 'deploy',
      status: 'running',
      organization_id: 'org-1',
      actor_subject: 'user-1',
      machine_id: 'server-1',
      module: 'deploy',
      module_id: 'module-1',
      started_at: '2026-08-16T10:00:00Z',
      finished_at: '2026-08-16T10:05:00Z',
      created_at: '2026-08-16T10:00:00Z',
      updated_at: '2026-08-16T10:05:00Z',
    },
    events: [],
    events_source: 'observability',
    events_stored: false,
    events_message: 'events are not exposed for scoped detail',
    events_retention_days: 0,
    events_retention_expires_at: '2026-08-16T10:05:00Z',
    events_retained: false,
    events_unavailable_reason: 'retention',
  };
}

describe('host-group scoped execution detail hook', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('converts invalid scoped useGet success payloads into adapter failures without exposing raw payload', () => {
    const refresh = vi.fn();

    mockedUseApiGet.mockReturnValue([
      {
        $status: 'success',
        ...buildSafeDetail(),
        execution: {
          ...buildSafeDetail().execution,
          trace_id: 'trace-1',
        },
        events: [
          {
            id: 'event-1',
            message: 'private event payload',
          },
        ],
      } as Response<unknown>,
      refresh,
      { receivedAt: undefined },
    ]);

    const { result } = renderHook(() =>
      ApiHostGroupOperationExecution.useGet({
        machineId: 'server-1',
        operationId: 'operation-1',
      }),
    );

    const [response, returnedRefresh] = result.current;

    expect(returnedRefresh).toBe(refresh);
    expect(response.$status).toBe('failed');
    if (response.$status !== 'failed') throw new Error('Expected failure');
    expect(response.kind).toBe('adapter');
    expect(response).not.toHaveProperty('execution');
    expect(response).not.toHaveProperty('events');
  });

  it('returns parsed scoped execution detail from useGet success responses', () => {
    const refresh = vi.fn();

    mockedUseApiGet.mockReturnValue([
      {
        $status: 'success',
        ...buildSafeDetail(),
      },
      refresh,
      { receivedAt: undefined },
    ]);

    const { result } = renderHook(() =>
      ApiHostGroupOperationExecution.useGet({
        machineId: 'server-1',
        operationId: 'operation-1',
      }),
    );

    const [response, returnedRefresh] = result.current;

    expect(returnedRefresh).toBe(refresh);
    expect(response).toMatchObject({
      $status: 'success',
      execution: {
        id: 'execution-1',
      },
      events: [],
    });
  });
});
