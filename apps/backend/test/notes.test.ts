import { NoteListSchema, NoteSchema, ProblemSchema } from '@app/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, USER_B, type TestContext } from './helpers.ts';

describe('API notatek', () => {
  let ctx: TestContext;
  let tokenA: string;
  let tokenB: string;

  beforeAll(async () => {
    ctx = await createTestApp();
    tokenA = await ctx.issuer.sign();
    tokenB = await ctx.issuer.sign({ oid: USER_B });
  });

  afterAll(async () => {
    await ctx.close();
  });

  const createNote = async (token: string, payload: object) =>
    ctx.app.inject({
      method: 'POST',
      url: '/api/notes',
      headers: { authorization: `Bearer ${token}` },
      payload,
    });

  it('zwraca 401 bez tokenu, w formacie problem+json', async () => {
    const response = await ctx.app.inject({ method: 'GET', url: '/api/notes' });

    expect(response.statusCode).toBe(401);
    expect(response.headers['content-type']).toContain('application/problem+json');
    expect(response.headers['www-authenticate']).toBe('Bearer');
    expect(ProblemSchema.parse(response.json()).code).toBe('UNAUTHENTICATED');
  });

  it('zwraca 401 dla nieprawidłowego tokenu', async () => {
    const response = await ctx.app.inject({
      method: 'GET',
      url: '/api/notes',
      headers: { authorization: 'Bearer to-nie-jest-token' },
    });

    expect(response.statusCode).toBe(401);
  });

  it('tworzy notatkę i nie ujawnia identyfikatora właściciela', async () => {
    const response = await createNote(tokenA, { title: '  Plan wdrożenia  ', body: 'Kroki' });

    expect(response.statusCode).toBe(201);
    const note = NoteSchema.parse(response.json());
    expect(note.title).toBe('Plan wdrożenia');
    expect(response.json()).not.toHaveProperty('ownerId');
  });

  it('odrzuca pusty tytuł z opisem błędu pola', async () => {
    const response = await createNote(tokenA, { title: '   ' });

    expect(response.statusCode).toBe(400);
    const problem = ProblemSchema.parse(response.json());
    expect(problem.code).toBe('VALIDATION_FAILED');
    expect(problem.errors?.[0]?.path).toBe('body/title');
  });

  it('zwraca listę tylko z notatkami zalogowanego użytkownika', async () => {
    await createNote(tokenB, { title: 'Notatka B' });

    const response = await ctx.app.inject({
      method: 'GET',
      url: '/api/notes',
      headers: { authorization: `Bearer ${tokenA}` },
    });

    const titles = NoteListSchema.parse(response.json()).items.map((note) => note.title);
    expect(titles).toContain('Plan wdrożenia');
    expect(titles).not.toContain('Notatka B');
  });

  it('nie pozwala odczytać, zmienić ani usunąć cudzej notatki (IDOR) — odpowiada 404', async () => {
    const created = NoteSchema.parse((await createNote(tokenA, { title: 'Prywatna' })).json());
    const asB = { authorization: `Bearer ${tokenB}` };
    const url = `/api/notes/${created.id}`;

    const read = await ctx.app.inject({ method: 'GET', url, headers: asB });
    const update = await ctx.app.inject({
      method: 'PATCH',
      url,
      headers: asB,
      payload: { title: 'Przejęta' },
    });
    const remove = await ctx.app.inject({ method: 'DELETE', url, headers: asB });

    expect([read.statusCode, update.statusCode, remove.statusCode]).toEqual([404, 404, 404]);
  });

  it('zmiana jednego pola nie czyści pozostałych', async () => {
    const created = NoteSchema.parse(
      (await createNote(tokenA, { title: 'Stary tytuł', body: 'Ważna treść' })).json(),
    );

    const response = await ctx.app.inject({
      method: 'PATCH',
      url: `/api/notes/${created.id}`,
      headers: { authorization: `Bearer ${tokenA}` },
      payload: { title: 'Nowy tytuł' },
    });

    expect(NoteSchema.parse(response.json())).toMatchObject({
      title: 'Nowy tytuł',
      body: 'Ważna treść',
    });
  });

  it('aktualizuje i usuwa własną notatkę', async () => {
    const created = NoteSchema.parse((await createNote(tokenA, { title: 'Do zmiany' })).json());
    const asA = { authorization: `Bearer ${tokenA}` };
    const url = `/api/notes/${created.id}`;

    const update = await ctx.app.inject({
      method: 'PATCH',
      url,
      headers: asA,
      payload: { body: 'Nowa treść' },
    });
    expect(NoteSchema.parse(update.json()).body).toBe('Nowa treść');

    const remove = await ctx.app.inject({ method: 'DELETE', url, headers: asA });
    expect(remove.statusCode).toBe(204);

    const afterDelete = await ctx.app.inject({ method: 'GET', url, headers: asA });
    expect(afterDelete.statusCode).toBe(404);
  });

  it('odrzuca identyfikator, który nie jest UUID', async () => {
    const response = await ctx.app.inject({
      method: 'GET',
      url: '/api/notes/1%20OR%201=1',
      headers: { authorization: `Bearer ${tokenA}` },
    });

    expect(response.statusCode).toBe(400);
  });
});
