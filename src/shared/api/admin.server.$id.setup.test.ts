import { beforeEach, describe, expect, it, vi } from 'vitest';

import { apiDoPost } from '@/shared/libs/api-client/lib/apiDoPost';

import { doPost, jobIdOf, recipe } from './admin.server.$id.setup';

vi.mock('@/shared/libs/api-client/lib/apiDoPost', () => ({
  apiDoPost: vi.fn(),
}));

const mockedApiDoPost = vi.mocked(apiDoPost);

describe('admin server agent setup recipe', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('posts to the admin setup route of the server', () => {
    expect(recipe({ serverId: '113' })).toEqual({
      method: 'POST',
      url: '/v2/admin/servers/113/setup',
    });
  });

  it('encodes the server ID into the path', () => {
    expect(recipe({ serverId: 'a/b' }).url).toBe(
      '/v2/admin/servers/a%2Fb/setup',
    );
  });

  it('sends the request through the API client', async () => {
    mockedApiDoPost.mockResolvedValue({
      $status: 'success',
      execution_id: 'exec-1',
    } as never);

    await expect(doPost({ serverId: '113' })).resolves.toMatchObject({
      $status: 'success',
      execution_id: 'exec-1',
    });
    expect(mockedApiDoPost).toHaveBeenCalledWith({
      method: 'POST',
      url: '/v2/admin/servers/113/setup',
    });
  });
});

describe('jobIdOf', () => {
  it.each([
    [{ execution_id: 'exec-1' }, 'exec-1'],
    [{ job_id: 'job-1' }, 'job-1'],
    [{ execution_id: '', job_id: 'job-2' }, 'job-2'],
    [{}, undefined],
    [{ execution_id: 42 }, undefined],
  ])('reads %j as %s', (dto, expected) => {
    expect(jobIdOf(dto as never)).toBe(expected);
  });
});
