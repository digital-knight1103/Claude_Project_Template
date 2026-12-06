import { CreateNoteSchema } from '@app/shared';
import {
  Button,
  Field,
  Input,
  makeStyles,
  MessageBar,
  MessageBarBody,
  Textarea,
  tokens,
} from '@fluentui/react-components';
import { AddRegular } from '@fluentui/react-icons';
import { useState, type SubmitEvent } from 'react';
import { errorMessage } from '../../api/errorMessage.ts';
import { useCreateNote } from './useNotes.ts';

const useStyles = makeStyles({
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
    maxWidth: '640px',
  },
  actions: { display: 'flex', justifyContent: 'flex-start' },
});

type FieldErrors = Partial<Record<'title' | 'body', string>>;

export function NoteForm() {
  const styles = useStyles();
  const createNote = useCreateNote();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});

  const onSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    // Ten sam schemat co na backendzie — użytkownik widzi błąd od razu, backend i tak sprawdza ponownie.
    const parsed = CreateNoteSchema.safeParse({ title, body });
    if (!parsed.success) {
      const next: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if ((field === 'title' || field === 'body') && next[field] === undefined) {
          next[field] = issue.message;
        }
      }
      setErrors(next);
      return;
    }

    setErrors({});
    createNote.mutate(parsed.data, {
      onSuccess: () => {
        setTitle('');
        setBody('');
      },
    });
  };

  return (
    <form className={styles.form} onSubmit={onSubmit} noValidate aria-label="Nowa notatka">
      {createNote.isError && (
        <MessageBar intent="error">
          <MessageBarBody>{errorMessage(createNote.error)}</MessageBarBody>
        </MessageBar>
      )}
      <Field
        label="Tytuł"
        required
        validationMessage={errors.title ?? null}
        validationState={errors.title === undefined ? 'none' : 'error'}
      >
        <Input
          value={title}
          onChange={(_, data) => {
            setTitle(data.value);
          }}
          maxLength={200}
        />
      </Field>
      <Field
        label="Treść"
        validationMessage={errors.body ?? null}
        validationState={errors.body === undefined ? 'none' : 'error'}
      >
        <Textarea
          value={body}
          onChange={(_, data) => {
            setBody(data.value);
          }}
          resize="vertical"
        />
      </Field>
      <div className={styles.actions}>
        <Button
          type="submit"
          appearance="primary"
          icon={<AddRegular />}
          disabled={createNote.isPending}
        >
          Dodaj notatkę
        </Button>
      </div>
    </form>
  );
}
