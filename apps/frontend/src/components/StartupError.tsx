import {
  FluentProvider,
  MessageBar,
  MessageBarBody,
  MessageBarTitle,
} from '@fluentui/react-components';
import { lightTheme } from '../theme/theme.ts';

/** Ekran, gdy aplikacja nie może wystartować (np. brak konfiguracji). Bez szczegółów technicznych. */
export function StartupError({ error }: { error: unknown }) {
  console.error(error);
  return (
    <FluentProvider theme={lightTheme}>
      <MessageBar intent="error">
        <MessageBarBody>
          <MessageBarTitle>Aplikacja nie mogła się uruchomić</MessageBarTitle>
          Odśwież stronę. Jeśli problem wróci, zgłoś go do zespołu wsparcia.
        </MessageBarBody>
      </MessageBar>
    </FluentProvider>
  );
}
