import { index, pgTable, text, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';

// Jedyne źródło prawdy o strukturze bazy.
// Zmiana tutaj → `pnpm db:generate` → przejrzyj wygenerowany SQL w `drizzle/` → commit razem z kodem.
// Nigdy `drizzle-kit push` i nigdy ręczne zmiany na bazie.

export const notes = pgTable(
  'notes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    /** `oid` użytkownika z Entra ID — właściciel rekordu. */
    ownerId: uuid('owner_id').notNull(),
    title: varchar('title', { length: 200 }).notNull(),
    body: text('body').notNull().default(''),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [index('notes_owner_id_idx').on(table.ownerId)],
);

export type NoteRow = typeof notes.$inferSelect;
