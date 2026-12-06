import {
  makeStyles,
  MessageBar,
  MessageBarBody,
  MessageBarTitle,
  Spinner,
  Text,
  tokens,
} from '@fluentui/react-components';
import type { ReactNode } from 'react';
import { errorMessage } from '../api/errorMessage.ts';

// Każdy widok z danymi ma 4 stany: ładowanie, błąd, pusto, dane.
// Ten komponent obsługuje trzy pierwsze, żeby każdy ekran wyglądał i zachowywał się tak samo.

const useStyles = makeStyles({
  empty: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: tokens.spacingVerticalS,
    padding: tokens.spacingVerticalXXL,
    color: tokens.colorNeutralForeground3,
  },
});

interface PageStateProps<T> {
  isPending: boolean;
  error: unknown;
  data: T | undefined;
  isEmpty: (data: T) => boolean;
  loadingLabel: string;
  emptyState: ReactNode;
  children: (data: T) => ReactNode;
}

export function PageState<T>(props: PageStateProps<T>) {
  const styles = useStyles();

  if (props.isPending) return <Spinner label={props.loadingLabel} />;
  if (props.error !== null && props.error !== undefined) {
    return (
      <MessageBar intent="error">
        <MessageBarBody>
          <MessageBarTitle>Nie udało się wczytać danych</MessageBarTitle>
          {errorMessage(props.error)}
        </MessageBarBody>
      </MessageBar>
    );
  }
  if (props.data === undefined || props.isEmpty(props.data)) {
    return (
      <div className={styles.empty}>
        <Text>{props.emptyState}</Text>
      </div>
    );
  }
  return <>{props.children(props.data)}</>;
}
