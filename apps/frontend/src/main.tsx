import { PublicAppConfigSchema } from '@app/shared';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App.tsx';
import { createMsal } from './auth/msal.ts';
import { StartupError } from './components/StartupError.tsx';

const container = document.getElementById('root');
if (container === null) throw new Error('Brak elementu #root w index.html');
const root = createRoot(container);

// Konfigurację (identyfikatory Entra ID) pobieramy z backendu w runtime,
// dzięki czemu jeden obraz kontenera działa na każdym środowisku.
async function start(): Promise<void> {
  const response = await fetch('/api/config', { headers: { accept: 'application/json' } });
  if (!response.ok) throw new Error(`Nie udało się pobrać konfiguracji (HTTP ${response.status})`);
  const config = PublicAppConfigSchema.parse(await response.json());
  const msal = await createMsal(config);

  root.render(
    <StrictMode>
      <App msal={msal} config={config} />
    </StrictMode>,
  );
}

start().catch((error: unknown) => {
  root.render(<StartupError error={error} />);
});
