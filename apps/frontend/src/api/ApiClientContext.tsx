import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useAccessToken } from '../auth/useAccessToken.ts';
import { createApiClient, type ApiClient } from './client.ts';

const ApiClientContext = createContext<ApiClient | null>(null);

export function ApiClientProvider({
  apiScope,
  children,
}: {
  apiScope: string;
  children: ReactNode;
}) {
  const getAccessToken = useAccessToken(apiScope);
  const client = useMemo(() => createApiClient(getAccessToken), [getAccessToken]);
  return <ApiClientContext value={client}>{children}</ApiClientContext>;
}

/** W testach podstawiamy tu fałszywego klienta — bez sieci i bez MSAL. */
export function TestApiClientProvider({
  client,
  children,
}: {
  client: ApiClient;
  children: ReactNode;
}) {
  return <ApiClientContext value={client}>{children}</ApiClientContext>;
}

export function useApiClient(): ApiClient {
  const client = useContext(ApiClientContext);
  if (client === null) throw new Error('useApiClient musi być użyty wewnątrz ApiClientProvider');
  return client;
}
