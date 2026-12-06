import { z } from 'zod';

// Przykładowa funkcja („notatki”) pokazuje wzorzec: kontrakt → trasa → serwis → test.
// Kopiuj ten wzorzec przy nowych funkcjach, a samą funkcję usuń, gdy przestanie być potrzebna.

export const NoteIdParamsSchema = z.object({
  id: z.uuid(),
});

export const NoteSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  body: z.string(),
  createdAt: z.iso.datetime({ offset: true }),
  updatedAt: z.iso.datetime({ offset: true }),
});
export type Note = z.infer<typeof NoteSchema>;

export const NoteListSchema = z.object({
  items: z.array(NoteSchema),
});
export type NoteList = z.infer<typeof NoteListSchema>;

const noteTitle = z
  .string()
  .trim()
  .min(1, 'Podaj tytuł')
  .max(200, 'Tytuł może mieć maksymalnie 200 znaków');
const noteBody = z.string().max(10_000, 'Treść może mieć maksymalnie 10 000 znaków');

export const CreateNoteSchema = z.object({
  title: noteTitle,
  body: noteBody.default(''),
});
export type CreateNoteInput = z.input<typeof CreateNoteSchema>;

// Uwaga: NIE używamy CreateNoteSchema.partial() — odziedziczyłoby `.default('')`
// i PATCH zmieniający tylko tytuł po cichu czyściłby treść notatki.
export const UpdateNoteSchema = z
  .object({
    title: noteTitle.optional(),
    body: noteBody.optional(),
  })
  .refine((value) => value.title !== undefined || value.body !== undefined, {
    error: 'Podaj co najmniej jedno pole do zmiany',
  });
export type UpdateNoteInput = z.input<typeof UpdateNoteSchema>;
