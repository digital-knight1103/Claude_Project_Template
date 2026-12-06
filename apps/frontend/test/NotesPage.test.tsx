import type { Note } from '@app/shared';
import { FluentProvider } from '@fluentui/react-components';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { TestApiClientProvider } from '../src/api/ApiClientContext.tsx';
import { ApiError, type ApiClient } from '../src/api/client.ts';
import { NotesPage } from '../src/features/notes/NotesPage.tsx';
import { lightTheme } from '../src/theme/theme.ts';

// Testujemy to, co widzi użytkownik (role, etykiety, teksty), a nie wewnętrzny stan komponentów.

const note: Note = {
  id: '0f8fad5b-d9cb-469f-a165-70867728950e',
  title: 'Plan wdrożenia',
  body: '',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

/**
 * Fałszywy klient API: odpowiedzi przechodzą przez te same schematy co w prawdziwej aplikacji,
 * a `sent` zapisuje, co komponent próbował wysłać.
 */
function fakeApi(options: { items?: Note[]; failWith?: Error } = {}) {
  const sent = vi.fn<(method: string, path: string, body: unknown) => void>();
  const api: ApiClient = {
    get: (schema) =>
      options.failWith === undefined
        ? Promise.resolve(schema.parse({ items: options.items ?? [] }))
        : Promise.reject(options.failWith),
    send: (schema, method, path, body) => {
      sent(method, path, body);
      return Promise.resolve(schema.parse(note));
    },
    delete: () => Promise.resolve(),
  };
  return { api, sent };
}

function renderPage(api: ApiClient) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <FluentProvider theme={lightTheme}>
      <TestApiClientProvider client={api}>
        <QueryClientProvider client={queryClient}>
          <NotesPage />
        </QueryClientProvider>
      </TestApiClientProvider>
    </FluentProvider>,
  );
}

describe('ekran notatek', () => {
  it('pokazuje stan pusty, gdy użytkownik nie ma notatek', async () => {
    renderPage(fakeApi().api);

    expect(await screen.findByText(/nie masz jeszcze żadnych notatek/i)).toBeInTheDocument();
  });

  it('pokazuje listę notatek', async () => {
    renderPage(fakeApi({ items: [note] }).api);

    expect(await screen.findByRole('cell', { name: 'Plan wdrożenia' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Usuń notatkę Plan wdrożenia' })).toBeInTheDocument();
  });

  it('pokazuje błąd walidacji i nie wysyła pustego formularza', async () => {
    const { api, sent } = fakeApi();
    renderPage(api);

    await userEvent.click(screen.getByRole('button', { name: /dodaj notatkę/i }));

    expect(await screen.findByText('Podaj tytuł')).toBeInTheDocument();
    expect(sent).not.toHaveBeenCalled();
  });

  it('wysyła poprawny formularz do API', async () => {
    const { api, sent } = fakeApi();
    renderPage(api);

    await userEvent.type(screen.getByRole('textbox', { name: /tytuł/i }), 'Spotkanie zespołu');
    await userEvent.click(screen.getByRole('button', { name: /dodaj notatkę/i }));

    expect(sent).toHaveBeenCalledWith('POST', '/notes', {
      title: 'Spotkanie zespołu',
      body: '',
    });
  });

  it('pokazuje zrozumiały komunikat, gdy API odmawia dostępu', async () => {
    renderPage(fakeApi({ failWith: new ApiError(403, undefined) }).api);

    expect(await screen.findByText('Nie masz uprawnień do tych danych.')).toBeInTheDocument();
  });
});
