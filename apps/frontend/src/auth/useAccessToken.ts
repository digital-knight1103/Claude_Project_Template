import { InteractionRequiredAuthError } from '@azure/msal-browser';
import { useMsal } from '@azure/msal-react';
import { useCallback } from 'react';

/**
 * Zwraca funkcję pobierającą token do API. Najpierw po cichu (z cache / odświeżenie),
 * a gdy Entra ID wymaga interakcji (np. MFA, wygasła sesja) — przekierowanie do logowania.
 */
export function useAccessToken(apiScope: string): () => Promise<string> {
  const { instance } = useMsal();

  return useCallback(async () => {
    const request = { scopes: [apiScope] };
    const account = instance.getActiveAccount() ?? instance.getAllAccounts()[0];
    if (account === undefined) {
      await instance.loginRedirect(request);
      throw new Error('Wymagane logowanie');
    }

    try {
      const result = await instance.acquireTokenSilent({ ...request, account });
      return result.accessToken;
    } catch (error) {
      if (error instanceof InteractionRequiredAuthError) {
        await instance.acquireTokenRedirect({ ...request, account });
      }
      throw error;
    }
  }, [instance, apiScope]);
}
