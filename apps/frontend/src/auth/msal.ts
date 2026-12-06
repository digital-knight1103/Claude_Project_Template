import type { PublicAppConfig } from '@app/shared';
import { BrowserCacheLocation, PublicClientApplication } from '@azure/msal-browser';

// Logowanie kontem firmowym przez Microsoft Entra ID (to samo konto co w Power Apps / M365).
// NIE piszemy własnego logowania i nie przechowujemy haseł.

export async function createMsal(config: PublicAppConfig): Promise<PublicClientApplication> {
  const msal = new PublicClientApplication({
    auth: {
      clientId: config.entra.clientId,
      authority: `https://login.microsoftonline.com/${config.entra.tenantId}`,
      redirectUri: window.location.origin,
      postLogoutRedirectUri: window.location.origin,
    },
    cache: {
      // sessionStorage: tokeny znikają po zamknięciu karty (mniejsze ryzyko niż localStorage).
      cacheLocation: BrowserCacheLocation.SessionStorage,
    },
  });

  await msal.initialize();
  const result = await msal.handleRedirectPromise();
  const account = result?.account ?? msal.getActiveAccount() ?? msal.getAllAccounts()[0];
  if (account !== undefined) msal.setActiveAccount(account);

  return msal;
}
