import type { Note } from '@app/shared';
import {
  Button,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  DialogTrigger,
  makeStyles,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
  Title2,
  tokens,
} from '@fluentui/react-components';
import { DeleteRegular } from '@fluentui/react-icons';
import { PageState } from '../../components/PageState.tsx';
import { NoteForm } from './NoteForm.tsx';
import { useDeleteNote, useNotes } from './useNotes.ts';

// Przykładowy ekran: wzorzec do kopiowania (lista + formularz + potwierdzenie usunięcia).

const useStyles = makeStyles({
  page: { display: 'flex', flexDirection: 'column', gap: tokens.spacingVerticalXL },
});

const dateFormat = new Intl.DateTimeFormat('pl-PL', { dateStyle: 'medium', timeStyle: 'short' });

function DeleteNoteButton({ note }: { note: Note }) {
  const deleteNote = useDeleteNote();
  return (
    <Dialog>
      <DialogTrigger disableButtonEnhancement>
        <Button
          appearance="subtle"
          icon={<DeleteRegular />}
          aria-label={`Usuń notatkę ${note.title}`}
        />
      </DialogTrigger>
      <DialogSurface>
        <DialogBody>
          <DialogTitle>Usunąć notatkę?</DialogTitle>
          <DialogContent>
            Notatka „{note.title}” zostanie usunięta na stałe. Tej operacji nie można cofnąć.
          </DialogContent>
          <DialogActions>
            <DialogTrigger disableButtonEnhancement>
              <Button appearance="secondary">Anuluj</Button>
            </DialogTrigger>
            <DialogTrigger disableButtonEnhancement>
              <Button
                appearance="primary"
                onClick={() => {
                  deleteNote.mutate(note.id);
                }}
              >
                Usuń
              </Button>
            </DialogTrigger>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}

export function NotesPage() {
  const styles = useStyles();
  const notes = useNotes();

  return (
    <section className={styles.page}>
      <Title2 as="h1">Notatki</Title2>
      <NoteForm />
      <PageState
        isPending={notes.isPending}
        error={notes.error}
        data={notes.data}
        isEmpty={(data) => data.items.length === 0}
        loadingLabel="Wczytywanie notatek…"
        emptyState="Nie masz jeszcze żadnych notatek. Dodaj pierwszą powyżej."
      >
        {(data) => (
          <Table aria-label="Lista notatek">
            <TableHeader>
              <TableRow>
                <TableHeaderCell>Tytuł</TableHeaderCell>
                <TableHeaderCell>Ostatnia zmiana</TableHeaderCell>
                <TableHeaderCell>Akcje</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((note) => (
                <TableRow key={note.id}>
                  <TableCell>{note.title}</TableCell>
                  <TableCell>{dateFormat.format(new Date(note.updatedAt))}</TableCell>
                  <TableCell>
                    <DeleteNoteButton note={note} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </PageState>
    </section>
  );
}
