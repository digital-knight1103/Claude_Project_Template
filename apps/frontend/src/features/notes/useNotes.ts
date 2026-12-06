import { NoteListSchema, NoteSchema, type CreateNoteInput } from '@app/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '../../api/ApiClientContext.tsx';

// Dane z API tylko przez TanStack Query: cache, ładowanie i błędy w jednym miejscu.

const notesKey = ['notes'] as const;

export function useNotes() {
  const api = useApiClient();
  return useQuery({
    queryKey: notesKey,
    queryFn: () => api.get(NoteListSchema, '/notes'),
  });
}

export function useCreateNote() {
  const api = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateNoteInput) => api.send(NoteSchema, 'POST', '/notes', input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: notesKey }),
  });
}

export function useDeleteNote() {
  const api = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/notes/${encodeURIComponent(id)}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: notesKey }),
  });
}
