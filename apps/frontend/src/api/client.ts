import { ProblemSchema, type Problem } from '@app/shared';
import type { z } from 'zod';

// Jedyny klient HTTP w aplikacji. Każda odpowiedź jest walidowana tym samym schematem,
// którego używa backend — nigdy nie przepisujemy typów API ręcznie.

export class ApiError extends Error {
  readonly status: number;
  readonly problem: Problem | undefined;

  constructor(status: number, problem: Problem | undefined) {
    super(problem?.detail ?? problem?.title ?? `Błąd HTTP ${status}`);
    this.name = 'ApiError';
    this.status = status;
    this.problem = problem;
  }
}

export interface ApiClient {
  get<T>(schema: z.ZodType<T>, path: string): Promise<T>;
  send<T>(schema: z.ZodType<T>, method: 'POST' | 'PATCH', path: string, body: unknown): Promise<T>;
  delete(path: string): Promise<void>;
}

type Fetch = typeof fetch;

export function createApiClient(getAccessToken: () => Promise<string>, fetchFn: Fetch = fetch) {
  async function call(method: string, path: string, body?: unknown): Promise<Response> {
    const headers = new Headers({
      accept: 'application/json',
      authorization: `Bearer ${await getAccessToken()}`,
    });
    const init: RequestInit = { method, headers };
    if (body !== undefined) {
      headers.set('content-type', 'application/json');
      init.body = JSON.stringify(body);
    }

    const response = await fetchFn(`/api${path}`, init);
    if (!response.ok) {
      const payload: unknown = await response.json().catch(() => undefined);
      const problem = ProblemSchema.safeParse(payload);
      throw new ApiError(response.status, problem.success ? problem.data : undefined);
    }
    return response;
  }

  const client: ApiClient = {
    async get(schema, path) {
      return schema.parse(await (await call('GET', path)).json());
    },
    async send(schema, method, path, body) {
      return schema.parse(await (await call(method, path, body)).json());
    },
    async delete(path) {
      await call('DELETE', path);
    },
  };
  return client;
}
