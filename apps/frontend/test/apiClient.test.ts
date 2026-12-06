import { NoteListSchema } from '@app/shared';
import { describe, expect, it, vi } from 'vitest';
import { ApiError, createApiClient } from '../src/api/client.ts';

describe('klient API', () => {
  it('dołącza token dostępu i waliduje odpowiedź schematem', async () => {
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(Response.json({ items: [] }));
    const client = createApiClient(() => Promise.resolve('token-123'), fetchFn);

    await expect(client.get(NoteListSchema, '/notes')).resolves.toEqual({ items: [] });
    const init = fetchFn.mock.calls[0]?.[1];
    expect(new Headers(init?.headers).get('authorization')).toBe('Bearer token-123');
  });

  it('zamienia odpowiedź problem+json na ApiError', async () => {
    const problem = {
      type: 'about:blank',
      title: 'Nie znaleziono',
      status: 404,
      code: 'NOT_FOUND',
    };
    const fetchFn = vi
      .fn<typeof fetch>()
      .mockResolvedValue(Response.json(problem, { status: 404 }));
    const client = createApiClient(() => Promise.resolve('t'), fetchFn);

    const error: unknown = await client.get(NoteListSchema, '/notes/x').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).problem?.code).toBe('NOT_FOUND');
  });

  it('odrzuca odpowiedź niezgodną z kontraktem', async () => {
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(Response.json({ items: 'zle' }));
    const client = createApiClient(() => Promise.resolve('t'), fetchFn);

    await expect(client.get(NoteListSchema, '/notes')).rejects.toThrow();
  });
});
