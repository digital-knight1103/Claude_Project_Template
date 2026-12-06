import { z } from 'zod';

// Publiczna konfiguracja frontendu, serwowana przez backend pod /api/config.
// Dzięki temu ten sam obraz kontenera działa na każdym środowisku (build once, deploy many).
// Tu trafiają WYŁĄCZNIE identyfikatory publiczne — nigdy sekrety.

export const PublicAppConfigSchema = z.object({
  entra: z.object({
    tenantId: z.uuid(),
    clientId: z.uuid(),
    apiScope: z.string().min(1),
  }),
  environment: z.enum(['development', 'test', 'staging', 'production']),
});
export type PublicAppConfig = z.infer<typeof PublicAppConfigSchema>;
