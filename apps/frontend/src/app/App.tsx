import type { PublicAppConfig } from '@app/shared';
import { InteractionType, type PublicClientApplication } from '@azure/msal-browser';
import { MsalAuthenticationTemplate, MsalProvider } from '@azure/msal-react';
import { FluentProvider, Spinner } from '@fluentui/react-components';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router';
import { ApiClientProvider } from '../api/ApiClientContext.tsx';
import { NotFoundPage } from '../components/NotFoundPage.tsx';
import { StartupError } from '../components/StartupError.tsx';
import { NotesPage } from '../features/notes/NotesPage.tsx';
import { lightTheme } from '../theme/theme.ts';
import { AppShell } from './AppShell.tsx';

const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <NotesPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);

interface AppProps {
  msal: PublicClientApplication;
  config: PublicAppConfig;
}

export function App({ msal, config }: AppProps) {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1 } } }),
  );
  const loginRequest = { scopes: [config.entra.apiScope] };

  return (
    <FluentProvider theme={lightTheme}>
      <MsalProvider instance={msal}>
        {/* Cała aplikacja wymaga zalogowania kontem firmowym. */}
        <MsalAuthenticationTemplate
          interactionType={InteractionType.Redirect}
          authenticationRequest={loginRequest}
          loadingComponent={() => <Spinner label="Logowanie…" />}
          errorComponent={({ error }) => <StartupError error={error} />}
        >
          <ApiClientProvider apiScope={config.entra.apiScope}>
            <QueryClientProvider client={queryClient}>
              <RouterProvider router={router} />
            </QueryClientProvider>
          </ApiClientProvider>
        </MsalAuthenticationTemplate>
      </MsalProvider>
    </FluentProvider>
  );
}
