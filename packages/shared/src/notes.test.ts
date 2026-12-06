import { describe, expect, it } from 'vitest';
import { CreateNoteSchema, UpdateNoteSchema } from './notes.ts';

describe('kontrakty notatek', () => {
  it('przycina tytuł i ustawia pustą treść domyślnie', () => {
    expect(CreateNoteSchema.parse({ title: '  Spotkanie  ' })).toEqual({
      title: 'Spotkanie',
      body: '',
    });
  });

  it('nie przyjmuje pustej aktualizacji', () => {
    expect(UpdateNoteSchema.safeParse({}).success).toBe(false);
  });

  it('przyjmuje aktualizację jednego pola i nie dopisuje pozostałych', () => {
    expect(UpdateNoteSchema.parse({ title: 'Nowy tytuł' })).toEqual({ title: 'Nowy tytuł' });
  });
});
