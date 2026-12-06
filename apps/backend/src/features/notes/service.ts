import type { Note } from '@app/shared';
import { and, desc, eq } from 'drizzle-orm';
import type { Db } from '../../db/client.ts';
import { notes, type NoteRow } from '../../db/schema.ts';
import { notFound } from '../../lib/errors.ts';

// Logika biznesowa — bez dostępu do request/reply. Każde zapytanie filtruje po właścicielu (`ownerId`),
// więc użytkownik A nigdy nie zobaczy ani nie zmieni notatki użytkownika B (ochrona przed IDOR).

const MAX_LIST_SIZE = 100;

const toNote = (row: NoteRow): Note => ({
  id: row.id,
  title: row.title,
  body: row.body,
  createdAt: row.createdAt.toISOString(),
  updatedAt: row.updatedAt.toISOString(),
});

export interface NoteChanges {
  title?: string | undefined;
  body?: string | undefined;
}

export function createNotesService(db: Db) {
  const ownedBy = (ownerId: string, id: string) =>
    and(eq(notes.id, id), eq(notes.ownerId, ownerId));

  return {
    async list(ownerId: string): Promise<Note[]> {
      const rows = await db
        .select()
        .from(notes)
        .where(eq(notes.ownerId, ownerId))
        .orderBy(desc(notes.updatedAt))
        .limit(MAX_LIST_SIZE);
      return rows.map(toNote);
    },

    async get(ownerId: string, id: string): Promise<Note> {
      const [row] = await db.select().from(notes).where(ownedBy(ownerId, id)).limit(1);
      if (row === undefined) throw notFound('Notatka');
      return toNote(row);
    },

    async create(ownerId: string, input: { title: string; body: string }): Promise<Note> {
      const [row] = await db
        .insert(notes)
        .values({ ownerId, title: input.title, body: input.body })
        .returning();
      if (row === undefined) throw new Error('INSERT nie zwrócił rekordu');
      return toNote(row);
    },

    async update(ownerId: string, id: string, changes: NoteChanges): Promise<Note> {
      const values: Partial<Pick<NoteRow, 'title' | 'body'>> = {};
      if (changes.title !== undefined) values.title = changes.title;
      if (changes.body !== undefined) values.body = changes.body;

      const [row] = await db.update(notes).set(values).where(ownedBy(ownerId, id)).returning();
      if (row === undefined) throw notFound('Notatka');
      return toNote(row);
    },

    async remove(ownerId: string, id: string): Promise<void> {
      const deleted = await db
        .delete(notes)
        .where(ownedBy(ownerId, id))
        .returning({ id: notes.id });
      if (deleted.length === 0) throw notFound('Notatka');
    },
  };
}
