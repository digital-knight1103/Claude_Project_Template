import {
  CreateNoteSchema,
  NoteIdParamsSchema,
  NoteListSchema,
  NoteSchema,
  UpdateNoteSchema,
} from '@app/shared';
import type { FastifyPluginAsyncZod } from '@fastify/type-provider-zod';
import { z } from 'zod';
import { requirePrincipal } from '../../auth/plugin.ts';
import type { Db } from '../../db/client.ts';
import { createNotesService } from './service.ts';

// Handler: walidacja (schemat z @app/shared) → serwis → odpowiedź. Zero logiki biznesowej tutaj.
// Schemat odpowiedzi działa jak filtr: pola spoza NoteSchema (np. ownerId) nigdy nie wyjdą do klienta.

export const notesRoutes: FastifyPluginAsyncZod<{ db: Db }> = async (app, { db }) => {
  const service = createNotesService(db);

  app.get('/', { schema: { response: { 200: NoteListSchema } } }, async (request) => {
    const principal = requirePrincipal(request);
    return { items: await service.list(principal.oid) };
  });

  app.get(
    '/:id',
    { schema: { params: NoteIdParamsSchema, response: { 200: NoteSchema } } },
    async (request) => {
      const principal = requirePrincipal(request);
      return service.get(principal.oid, request.params.id);
    },
  );

  app.post(
    '/',
    { schema: { body: CreateNoteSchema, response: { 201: NoteSchema } } },
    async (request, reply) => {
      const principal = requirePrincipal(request);
      const note = await service.create(principal.oid, request.body);
      request.log.info(
        { audit: true, event: 'note.created', actor: principal.oid, noteId: note.id },
        'Utworzono notatkę',
      );
      return reply.code(201).send(note);
    },
  );

  app.patch(
    '/:id',
    {
      schema: { params: NoteIdParamsSchema, body: UpdateNoteSchema, response: { 200: NoteSchema } },
    },
    async (request) => {
      const principal = requirePrincipal(request);
      return service.update(principal.oid, request.params.id, request.body);
    },
  );

  app.delete(
    '/:id',
    { schema: { params: NoteIdParamsSchema, response: { 204: z.null() } } },
    async (request, reply) => {
      const principal = requirePrincipal(request);
      await service.remove(principal.oid, request.params.id);
      request.log.info(
        { audit: true, event: 'note.deleted', actor: principal.oid, noteId: request.params.id },
        'Usunięto notatkę',
      );
      return reply.code(204).send(null);
    },
  );
};
